import { z } from 'zod/v3';
import { createServerFn } from '@tanstack/react-start';
import { zite } from '@/lib/zite-db.server';
import { syncLeadToClickUp } from '@/lib/clickup.server';
import {
  freeSlots,
  getAppointmentSyncPatch,
  listConfirmedDiagnosisEvents,
  listAllPendingPaymentHolds,
  listPendingPaymentHolds,
  PAYMENT_HOLD_TYPE,
  SLOT_MIN,
} from '@/lib/calendar.server';

const MAX_ACTIVE_HOLDS = 4;

function isCalendarConflict(error: unknown) {
  if (!error || typeof error !== 'object') return false;
  if ('code' in error && Number(error.code) === 409) return true;
  if (!('response' in error) || !error.response || typeof error.response !== 'object') return false;
  return 'status' in error.response && Number(error.response.status) === 409;
}

export const bookSlot = createServerFn({ method: 'POST' })
  .inputValidator((d: unknown) => (z.object({
    sessionId: z.string().min(1),
    token: z.string().min(1),
    recordId: z.string(),
    start: z.string().datetime(),
    paymentMethod: z.enum(['transfer', 'payphone']),
  })).parse(d))
  .handler(async ({ data: input }) => {
    // 1. Validar sesión de servidor
    const session = await zite.sesionesDeDiagnostico.findOne({ id: input.sessionId });
    if (!session) {
      throw new Error('Sesión no encontrada.');
    }
    if (session.tokenDeSesion !== input.token) {
      throw new Error('Token de sesión inválida.');
    }
    const expiresAt = session.fechaDeExpiracion ? new Date(session.fechaDeExpiracion).getTime() : 0;
    if (!expiresAt || Date.now() > expiresAt) {
      throw new Error('La sesión ha expirado.');
    }
    if (session.estado !== 'Completada') {
      throw new Error('La sesión no ha sido completada.');
    }
    if (!session.calificada) {
      throw new Error('El diagnóstico no está calificado.');
    }
    // 1b. Verificar los cinco criterios de calificación en el servidor
    if (!(session.criterioSectorElegible && session.criterioProblemaComercial && session.criterioDisposicionAInvertir && session.criterioAutoridadDeDecision && session.criterioUrgencia)) {
      throw new Error('No se cumplen los cinco criterios de calificación.');
    }
    // 2. Verificar que la sesión esté vinculada a este diagnóstico
    const linkedLeadValue = session.leadAsociado;
    const linkedLeadId = Array.isArray(linkedLeadValue) ? linkedLeadValue[0] : linkedLeadValue;
    if (linkedLeadId !== input.recordId) {
      throw new Error('La sesión no pertenece a este diagnóstico.');
    }

    // 3. Buscar el diagnóstico y verificar que esté calificado
    const rec = await zite.diagnosticosWhatsApp.findOne({ id: input.recordId });
    if (!rec || !rec.califica || !rec.correo) throw new Error('No se puede agendar para este registro.');
    const { slots, cal } = await freeSlots();
    const confirmedEvents = await listConfirmedDiagnosisEvents(cal, rec.id, rec.citaAgendada);
    if (confirmedEvents.length > 1) {
      throw new Error('Este lead tiene más de una cita confirmada; revisa Google Calendar y el CRM antes de agendar.');
    }
    const confirmedStart = confirmedEvents[0]?.start?.dateTime ?? null;
    const appointmentPatch = getAppointmentSyncPatch(rec, confirmedStart);
    if (appointmentPatch) {
      await zite.diagnosticosWhatsApp.update({ id: rec.id, record: appointmentPatch });
    }
    if (confirmedStart) throw new Error('Ya tienes una cita agendada.');
    if (
      rec.citaAgendada &&
      Date.parse(rec.citaAgendada) > Date.now() &&
      appointmentPatch?.citaAgendada !== null
    ) {
      throw new Error('Ya tienes una cita agendada.');
    }
    const activeHolds = await listPendingPaymentHolds(cal, rec.id);
    if (activeHolds.length > 0) throw new Error('Ya tienes una pre-reserva pendiente. Envía el comprobante por WhatsApp para confirmarla.');
    // Límites contra pre-reservas masivas: un solo bloqueo pendiente por número de
    // WhatsApp y un tope global, para que nadie acapare la agenda con leads falsos.
    const whatsDigits = String(rec.whatsApp ?? '').replace(/\D/g, '');
    if (!whatsDigits) throw new Error('No se puede agendar sin un WhatsApp válido.');
    const allHolds = await listAllPendingPaymentHolds(cal);
    if (allHolds.some((e) => e.extendedProperties?.private?.whatsDigits === whatsDigits)) {
      throw new Error('Ya existe una pre-reserva pendiente para este WhatsApp. Envía el comprobante para confirmarla.');
    }
    if (allHolds.length >= MAX_ACTIVE_HOLDS) {
      throw new Error('Hay varias pre-reservas en curso. Inténtalo de nuevo en unos minutos.');
    }
    const start = new Date(input.start).toISOString();
    if (!slots.includes(start)) throw new Error('Ese horario ya no está disponible. Elige otro.');
    const end = new Date(Date.parse(start) + SLOT_MIN * 60_000).toISOString();
    const now = Date.now();
    const holdExpiresAt = Math.min(now + 15 * 60_000, Date.parse(start) - 30 * 60_000);
    const paymentMethodLabel = input.paymentMethod === 'transfer' ? 'transferencia o depósito' : 'tarjeta mediante PayPhone';
    let calendarEventId: string | undefined;
    const holdDetails = {
      summary: `Pre-reserva pendiente de pago – ${rec.nombresCompletos ?? rec.correo}`,
      description: [
        'Pre-reserva pendiente de validación manual del pago.',
        `Método elegido: ${paymentMethodLabel}.`,
        `WhatsApp: ${rec.whatsApp ?? '—'}`,
        `Vence: ${new Date(holdExpiresAt).toISOString()}`,
      ].join('\n'),
      status: 'tentative',
      transparency: 'opaque',
      start: { dateTime: start },
      end: { dateTime: end },
      extendedProperties: {
        private: {
          bookingType: PAYMENT_HOLD_TYPE,
          leadId: rec.id,
          holdExpiresAt: new Date(holdExpiresAt).toISOString(),
          paymentMethod: input.paymentMethod,
          whatsDigits,
        },
      },
    };
    const baseEventId = `0${Date.parse(start).toString(16)}`;
    for (let generation = 0; generation < 100; generation++) {
      try {
        const event = await cal.events.insert({
          calendarId: 'primary',
          sendUpdates: 'none',
          requestBody: {
            ...holdDetails,
            id: generation === 0 ? baseEventId : `${baseEventId}${generation.toString(32)}`,
          },
        });
        calendarEventId = event.data.id ?? undefined;
        break;
      } catch (error) {
        if (!isCalendarConflict(error)) throw error;
        const refreshedSlots = (await freeSlots()).slots;
        if (!refreshedSlots.includes(start)) {
          throw new Error('Ese horario acaba de ser pre-reservado. Elige otro.');
        }
      }
    }
    if (!calendarEventId) {
      throw new Error('No pude renovar el identificador de la pre-reserva anterior. Actualiza la agenda e inténtalo de nuevo.');
    }
    await syncLeadToClickUp(rec.id, { start, expiresAt: new Date(holdExpiresAt).toISOString(), paymentMethod: input.paymentMethod });
    return { success: true, start, expiresAt: new Date(holdExpiresAt).toISOString(), paymentMethod: input.paymentMethod };
  });
