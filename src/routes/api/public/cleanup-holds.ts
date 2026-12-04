import { createFileRoute } from '@tanstack/react-router';
import { authenticateCronRequest } from '@/integrations/supabase/cron-auth';
import { calendarClient, cleanupExpiredPaymentHolds } from '@/lib/calendar.server';

async function cleanupHandler({ request }: { request: Request }) {
  const authFailure = await authenticateCronRequest(request);
  if (authFailure) return authFailure;

  try {
    const calendar = await calendarClient();
    const result = await cleanupExpiredPaymentHolds(calendar);
    return Response.json({ success: true, ...result });
  } catch (error) {
    console.error('No se pudieron liberar las pre-reservas vencidas:', JSON.stringify({ name: error instanceof Error ? error.name : 'UnknownError' }));
    return Response.json({ success: false, error: 'No se pudo completar la limpieza.' }, { status: 500 });
  }
}

export const Route = createFileRoute('/api/public/cleanup-holds')({
  server: {
    handlers: {
      GET: cleanupHandler,
      POST: cleanupHandler,
    },
  },
});
