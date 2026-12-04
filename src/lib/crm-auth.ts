// Server-function middleware: only the explicitly authorized Ecoss Lead admin may access CRM.
import { createMiddleware, createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';

const CRM_ADMIN_EMAIL = 'ecosslead@gmail.com';

export const requireCrmAdmin = createMiddleware({ type: 'function' })
  .middleware([requireSupabaseAuth])
  .server(async ({ next, context }) => {
    const email = typeof context.claims?.email === 'string'
      ? context.claims.email.trim().toLowerCase()
      : '';

    if (email !== CRM_ADMIN_EMAIL) {
      throw new Error('No tienes acceso al CRM.');
    }

    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { data, error } = await supabaseAdmin.rpc('has_role', {
      _user_id: context.userId,
      _role: 'admin',
    });

    if (error || !data) throw new Error('No tienes acceso al CRM.');
    return next({ context: { crmUserEmail: email } });
  });

// Called by the /crm route before rendering any CRM UI.
export const assertCrmAccess = createServerFn({ method: 'GET' })
  .middleware([requireCrmAdmin])
  .handler(async () => ({ authorized: true }));
