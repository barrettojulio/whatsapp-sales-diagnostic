// Server-function middleware: only signed-in CRM admins may call CRM functions.
import { createMiddleware } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';

export const requireCrmAdmin = createMiddleware({ type: 'function' })
  .middleware([requireSupabaseAuth])
  .server(async ({ next, context }) => {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { data, error } = await supabaseAdmin.rpc('has_role', { _user_id: context.userId, _role: 'admin' });
    if (error || !data) throw new Error('No tienes acceso al CRM.');
    const email = typeof context.claims?.email === 'string' ? context.claims.email : '';
    return next({ context: { crmUserEmail: email } });
  });
