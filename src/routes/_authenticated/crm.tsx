import { createFileRoute } from '@tanstack/react-router';
import CrmApp from '@/crm/CrmApp';
import { assertCrmAccess } from '@/lib/crm-auth';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';

export const Route = createFileRoute('/_authenticated/crm')({
  head: () => ({ meta: [
    { title: 'Seguimiento de leads | CRM Ecoss Lead' },
    { name: 'description', content: 'Gestiona diagnósticos comerciales, pagos y citas de Ecoss Lead.' },
    { property: 'og:title', content: 'Seguimiento de leads | CRM Ecoss Lead' },
    { property: 'og:description', content: 'Gestión comercial de diagnósticos y citas de Ecoss Lead.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' },
    { name: 'robots', content: 'noindex' },
  ] }),
  beforeLoad: async () => {
    await assertCrmAccess();
  },
  component: CrmApp,
  errorComponent: NoAccess,
});

function NoAccess() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-xl font-semibold">No tienes acceso al CRM</h1>
      <p className="text-sm text-muted-foreground">Inicia sesión con la cuenta autorizada de Ecoss Lead.</p>
      <Button onClick={async () => { await supabase.auth.signOut(); window.location.href = '/auth'; }}>
        Cambiar de cuenta
      </Button>
    </div>
  );
}
