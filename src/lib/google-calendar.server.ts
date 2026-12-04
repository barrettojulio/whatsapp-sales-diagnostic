// Minimal Google Calendar v3 client with the same call shape as googleapis' calendar_v3,
// routed through the Lovable connector gateway.
import { gatewayFetch } from './gateway.server';

export namespace calendar_v3 {
  export type Schema$Event = {
    id?: string | null;
    status?: string | null;
    summary?: string | null;
    description?: string | null;
    location?: string | null;
    transparency?: string | null;
    start?: { dateTime?: string | null; date?: string | null; timeZone?: string | null } | null;
    end?: { dateTime?: string | null; date?: string | null; timeZone?: string | null } | null;
    attendees?: { email?: string | null; displayName?: string | null; responseStatus?: string | null }[] | null;
    extendedProperties?: { private?: Record<string, string> | null; shared?: Record<string, string> | null } | null;
    [key: string]: any;
  };
  export type Calendar = ReturnType<typeof createCalendar>;
}

const call = (path: string, init?: Parameters<typeof gatewayFetch>[3]) =>
  gatewayFetch('google_calendar', 'GOOGLE_CALENDAR_API_KEY', `/calendar/v3${path}`, init);

function createCalendar() {
  return {
    events: {
      async list(p: { calendarId: string; [k: string]: any }) {
        const { calendarId, ...query } = p;
        return { data: await call(`/calendars/${encodeURIComponent(calendarId)}/events`, { query }) as { items?: calendar_v3.Schema$Event[]; nextPageToken?: string } };
      },
      async insert(p: { calendarId: string; requestBody: calendar_v3.Schema$Event; sendUpdates?: string; conferenceDataVersion?: number }) {
        return { data: await call(`/calendars/${encodeURIComponent(p.calendarId)}/events`, { method: 'POST', query: { sendUpdates: p.sendUpdates, conferenceDataVersion: p.conferenceDataVersion }, body: p.requestBody }) as calendar_v3.Schema$Event };
      },
      async patch(p: { calendarId: string; eventId: string; requestBody: calendar_v3.Schema$Event; sendUpdates?: string; conferenceDataVersion?: number }) {
        return { data: await call(`/calendars/${encodeURIComponent(p.calendarId)}/events/${encodeURIComponent(p.eventId)}`, { method: 'PATCH', query: { sendUpdates: p.sendUpdates, conferenceDataVersion: p.conferenceDataVersion }, body: p.requestBody }) as calendar_v3.Schema$Event };
      },
      async delete(p: { calendarId: string; eventId: string; sendUpdates?: string }) {
        return { data: await call(`/calendars/${encodeURIComponent(p.calendarId)}/events/${encodeURIComponent(p.eventId)}`, { method: 'DELETE', query: { sendUpdates: p.sendUpdates } }) };
      },
    },
    settings: {
      async get(p: { setting: string }) {
        return { data: await call(`/users/me/settings/${encodeURIComponent(p.setting)}`) as { value?: string } };
      },
    },
    freebusy: {
      async query(p: { requestBody: AnyBody }) {
        return { data: await call('/freeBusy', { method: 'POST', body: p.requestBody }) as { calendars?: Record<string, { busy?: { start?: string; end?: string }[]; errors?: unknown[] }> } };
      },
    },
  };
}
type AnyBody = Record<string, unknown>;

export function calendarClient() {
  return createCalendar();
}
