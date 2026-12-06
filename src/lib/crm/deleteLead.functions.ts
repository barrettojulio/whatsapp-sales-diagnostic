import { z } from 'zod/v3';
import { createServerFn } from '@tanstack/react-start';
import { requireCrmAdmin } from '@/lib/crm-auth';
import { zite } from '@/lib/zite-db.server';
import {
  calendarClient,
  CONFIRMED_DIAGNOSIS_TYPE,
  listLeadBookingEvents,
} from '@/lib/calendar.server';
import { deleteZoomMeeting } from '@/lib/zoom.server';

function getZoomMeetingId(event: { location?: string | null; description?: string | null }) {
  const links = [
    event.location?.trim(),
    event.description?.match(/Reunión de Zoom:\s*(https:\/\/\S+)/i)?.[1],
  ].filter((link): link is string => !!link);

  for (const link of links) {
    let url: URL;
    try {
      url = new URL(link);
    } catch {
      continue;
    }
    if (url.protocol !== 'https:' || (url.hostname !== 'zoom.us' && !url.hostname.endsWith('.zoom.us'))) continue;
    const meetingId = url.pathname.match(/^\/j\/(\d+)\/?$/)?.[1];
    if (meetingId) return meetingId;
  }
  return null;
}

function isCalendarEventMissing(error: unknown) {
  if (!error || typeof error !== 'object') return false;
  if ('code' in error && Number(error.code) === 404) return true;
  return 'response' in error && !!error.response && typeof error.response === 'object'
    && 'status' in error.response && Number(error.response.status) === 404;
}

export const deleteLead = createServerFn({ method: 'POST' }).middleware([requireCrmAdmin])
  .inputValidator((d: unknown) => (z.object({ id: z.string().min(1) })).parse(d))
  .handler(async ({ data }) => {
    const lead = await zite.diagnosticosWhatsApp.findOne({ id: data.id });
    if (!lead) throw new Error('No se encontró el lead o ya fue eliminado.');
    const calendar = await calendarClient();
    const events = await listLeadBookingEvents(calendar, data.id);
    if (events.some((event) => !event.id)) {
      throw new Error('No pude identificar una reserva de este lead en Google Calendar; revisa el evento antes de eliminarlo.');
    }

    const confirmedEvents = events.filter((event) =>
      event.extendedProperties?.private?.bookingType === CONFIRMED_DIAGNOSIS_TYPE
    );
    const meetingIds = confirmedEvents.map(getZoomMeetingId);
    if (meetingIds.some((meetingId) => meetingId === null)) {
      throw new Error('No pude identificar una reunión de Zoom asociada; revisa el evento antes de eliminar el lead.');
    }

    const uniqueMeetingIds = new Set(meetingIds.filter((meetingId): meetingId is string => meetingId !== null));
    await Promise.all([...uniqueMeetingIds].map(async (meetingId) => {
      try {
        await deleteZoomMeeting(meetingId);
      } catch (error) {
        console.warn(`No se pudo eliminar la reunión de Zoom ${meetingId}:`, error);
      }
    }));
    await Promise.all(events.map(async (event) => {
      try {
        await calendar.events.delete({
          calendarId: 'primary',
          eventId: event.id!,
          sendUpdates: event.extendedProperties?.private?.bookingType === CONFIRMED_DIAGNOSIS_TYPE ? 'all' : 'none',
        });
      } catch (error) {
        if (!isCalendarEventMissing(error)) throw error;
      }
    }));
    await zite.diagnosticosWhatsApp.delete({ id: data.id });
    return { success: true };
  });
