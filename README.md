# Ecoss Lead — WhatsApp Sales Diagnostic

Aplicación web para diagnosticar el proceso comercial de negocios que venden productos físicos por WhatsApp y administrar los leads resultantes en un CRM.

## Estado del proyecto

La migración desde Zite hacia Lovable Cloud está en preparación. La aplicación publicada en Zite continúa siendo la referencia de producción. Esta rama no está autorizada para producción hasta completar las validaciones descritas en [la guía de entrega a Lovable](docs/LOVABLE_HANDOFF.md).

## Funcionalidades principales

- Diagnóstico conversacional asistido por Fernanda.
- Calificación comercial con estados independientes del estado técnico de sesión.
- Captura secuencial de nombre completo, WhatsApp internacional y nombre del negocio.
- Generación y registro del diagnóstico.
- CRM para leads, actividad, seguimiento, pagos y agenda.
- Integraciones previstas con AI Gateway, Google Calendar, Gmail y Zoom.

## Arquitectura objetivo

- TanStack Start + React.
- Lovable Cloud y Supabase para servidor, base de datos y autenticación.
- Lovable AI Gateway para llamadas al modelo.
- Conectores de Lovable para Google Calendar y Gmail.
- Zoom Server-to-Server OAuth.
- GitHub para control de versiones.

## Desarrollo local

Requiere Bun y las variables de entorno indicadas en `.env.example`.

```bash
bun install --frozen-lockfile
bun run dev
```

Comprobaciones:

```bash
bun run lint
bun run test
bun run build
```

## Documentación

- [Entrega técnica a Lovable](docs/LOVABLE_HANDOFF.md): orden de trabajo, modelo de datos esperado, reglas funcionales, seguridad, integraciones y criterios de liberación.
- [Resumen de migración](docs/LOVABLE_MIGRATION.md): arquitectura y estado de preparación.

## Seguridad

No subir archivos `.env`, credenciales, service-role keys, tokens OAuth ni secretos. Configurar secretos únicamente en Lovable Cloud. No editar manualmente archivos generados ni migraciones administradas por Lovable; consultar `AGENTS.md`.
