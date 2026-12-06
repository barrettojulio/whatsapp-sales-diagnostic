import { z } from 'zod/v3';
import { createServerFn } from '@tanstack/react-start';
import { requireCrmAdmin } from '@/lib/crm-auth';
import { zite } from '@/lib/zite-db.server';
import { syncLeadToClickUp } from '@/lib/clickup.server';
import {
  CONFIRMED_DIAGNOSIS_TYPE,
  getAppointmentSyncPatch,
  listConfirmedDiagnosisEvents,
  calendarClient,
  cleanupExpiredPaymentHolds,
  listPendingPaymentHolds,
  SLOT_MIN,
} from '@/lib/calendar.server';
import { createZoomMeeting, deleteZoomMeeting } from '@/lib/zoom.server';

export const confirmPayment = createServerFn({ method: 'POST' }).middleware([requireCrmAdmin])
  .inputValidator((d: unknown) => (z.object({ leadId: z.string() })).parse(d))
  .handler(async ({ data }) => {
    const lead = await zite.diagnosticosWhatsApp.findOne({ id: data.leadId });
    if (!lead || !lead.califica || !lead.correo) throw new Error('No se puede confirmar el pago para este lead.');

    const cal = await calendarClient();
    await cleanupExpiredPaymentHolds(cal);
    const confirmedEvents = await listConfirmedDiagnosisEvents(cal, lead.id, lead.citaAgendada);
    if (confirmedEvents.length > 1) {
      throw new Error('Este lead tiene más de una cita confirmada; revisa Google Calendar y el CRM antes de validar el pago.');
    }
    const confirmedStart = confirmedEvents[0]?.start?.dateTime ?? null;
    const appointmentPatch = getAppointmentSyncPatch(lead, confirmedStart);
    if (appointmentPatch) {
      await zite.diagnosticosWhatsApp.update({ id: lead.id, record: appointmentPatch });
    }
    if (confirmedStart) throw new Error('Este lead ya tiene una cita confirmada.');
    if (
      lead.citaAgendada &&
      Date.parse(lead.citaAgendada) > Date.now() &&
      appointmentPatch?.citaAgendada !== null
    ) {
      throw new Error('Este lead ya tiene una cita confirmada.');
    }
    const holds = await listPendingPaymentHolds(cal, data.leadId);
    if (holds.length !== 1) throw new Error('No hay una pre-reserva vigente que se pueda confirmar.');
    const hold = holds[0];
    if (hold.status !== 'tentative' || !hold.id || !hold.start?.dateTime || !hold.end?.dateTime) {
      throw new Error('La pre-reserva no está en un estado válido para confirmarse.');
    }

    const start = new Date(hold.start.dateTime).toISOString();
    if (Date.parse(start) <= Date.now()) throw new Error('La hora de la pre-reserva ya pasó.');
    const timeZone = hold.start.timeZone || (await cal.settings.get({ setting: 'timezone' })).data.value || 'America/Guayaquil';
    const originalPrivate = hold.extendedProperties?.private ?? {};
    let meeting: Awaited<ReturnType<typeof createZoomMeeting>> | undefined;
    let calendarPatchStarted = false;

    try {
      meeting = await createZoomMeeting(start, timeZone, SLOT_MIN);
      calendarPatchStarted = true;
      await cal.events.patch({
        calendarId: 'primary',
        eventId: hold.id,
        sendUpdates: 'all',
        requestBody: {
          summary: `Diagnóstico comercial – ${lead.nombresCompletos ?? lead.correo}`,
          description: [
            `WhatsApp: ${lead.whatsApp ?? '—'}`,
            `Etapa: ${lead.etapaDeCompra ?? '—'}/5`,
            '',
            'Resumen:',
            lead.resumenDelLead ?? '',
            '',
            `Pago validado manualmente.`,
            `Reunión de Zoom: ${meeting.joinUrl}`,
          ].join('\n'),
          location: meeting.joinUrl,
          status: 'confirmed',
          transparency: 'opaque',
          start: hold.start,
          end: hold.end,
          attendees: [{ email: lead.correo, displayName: lead.nombresCompletos ?? undefined }],
          extendedProperties: { private: { bookingType: CONFIRMED_DIAGNOSIS_TYPE, leadId: lead.id } },
        },
      });
      await zite.diagnosticosWhatsApp.update({
        id: lead.id,
        record: { citaAgendada: start, etapaCrm: 'Auditoría agendada' },
      });
    } catch (error) {
      if (calendarPatchStarted) {
        try {
          await cal.events.patch({
            calendarId: 'primary',
            eventId: hold.id,
            sendUpdates: 'all',
            requestBody: {
              summary: hold.summary,
              description: hold.description,
              location: hold.location,
              status: 'tentative',
              transparency: 'opaque',
              start: hold.start,
              end: hold.end,
              attendees: [],
              extendedProperties: { private: originalPrivate },
            },
          });
        } catch (cleanupError) {
          console.error('No se pudo restaurar la pre-reserva tras fallar la confirmación del pago.', cleanupError);
        }
      }
      if (meeting) {
        try {
          await deleteZoomMeeting(meeting.id);
        } catch (cleanupError) {
          console.error('No se pudo eliminar la reunión de Zoom tras fallar la confirmación del pago.', cleanupError);
        }
      }
      throw error;
    }

    await syncLeadToClickUp(lead.id, { start, paid: true, joinUrl: meeting.joinUrl });
    return { success: true, start, joinUrl: meeting.joinUrl };
  });
