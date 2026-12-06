import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { lovable } from '@/integrations/lovable';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';

export const Route = createFileRoute('/auth')({
  head: () => ({ meta: [{ title: 'Ingresar al CRM – Ecoss Lead' }, { name: 'robots', content: 'noindex' },
    { name: 'description', content: 'Acceso del equipo comercial de Ecoss Lead al seguimiento de leads.' },
    { property: 'og:title', content: 'Ingresar al CRM – Ecoss Lead' },
    { property: 'og:description', content: 'Acceso del equipo comercial al CRM de Ecoss Lead.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' },
  ] }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: '/crm', replace: true });
    });
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_IN') navigate({ to: '/crm', replace: true });
    });
    return () => data.subscription.unsubscribe();
  }, [navigate]);

  const signIn = async () => {
    setError('');
    setLoading(true);
    const result = await lovable.auth.signInWithOAuth('google', { redirect_uri: `${window.location.origin}/auth` });
    if (result.error) {
      setError('No se pudo iniciar sesión con Google. Inténtalo de nuevo.');
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="w-full max-w-sm space-y-5 rounded-2xl border bg-card p-8 text-center shadow-sm">
        <h1 className="text-2xl font-semibold">CRM de leads</h1>
        <p className="text-sm text-muted-foreground">Ingresa con la cuenta de Google autorizada de Ecoss Lead.</p>
        <Button className="w-full" onClick={signIn} disabled={loading}>
          {loading ? 'Abriendo Google…' : 'Continuar con Google'}
        </Button>
        {error && <p className="text-sm text-destructive">{error}</p>}
      </div>
    </main>
  );
}
