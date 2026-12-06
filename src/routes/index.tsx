import { createFileRoute } from "@tanstack/react-router";
import DiagnosticoApp from "@/diagnostico/DiagnosticoApp";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: 'Diagnóstico comercial por WhatsApp | Ecoss Lead' },
    { name: 'description', content: 'Evalúa tu proceso de ventas por WhatsApp con Fernanda y agenda tu diagnóstico comercial con Ecoss Lead.' },
    { property: 'og:title', content: 'Diagnóstico comercial por WhatsApp | Ecoss Lead' },
    { property: 'og:description', content: 'Evalúa tus ventas por WhatsApp y agenda tu diagnóstico comercial.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' },
  ] }),
  component: DiagnosticoApp,
});
