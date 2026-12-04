# Migración de Ecoss Lead a Lovable

## Estado

Esta rama prepara la capa de aplicación para Supabase/Lovable Cloud. No está lista para producción y no debe reemplazar la aplicación activa en Zite hasta completar las verificaciones.

## Servicios

- Lovable Cloud: runtime, funciones de servidor y AI Gateway.
- Supabase administrado desde Lovable: PostgreSQL y autenticación.
- GitHub: código fuente y control de versiones.
- Anthropic: modelo de Fernanda a través del AI Gateway de Lovable.
- Google Calendar y Gmail: conectores de Lovable.
- Zoom: OAuth Server-to-Server.

## Secretos y variables requeridos

Configurar en Lovable Cloud Secrets; nunca guardar valores reales en GitHub:

- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `LOVABLE_API_KEY`
- `GOOGLE_CALENDAR_API_KEY`
- `GOOGLE_MAIL_API_KEY`
- `ZOOM_ACCOUNT_ID`
- `ZOOM_CLIENT_ID`
- `ZOOM_CLIENT_SECRET`
- `ZOOM_HOST_EMAIL`

Las variables `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY` se usan como alternativas de build para el cliente, según la configuración del proyecto Lovable.

## Cambios de código ya preparados

- Las funciones del CRM que consultaban tablas de relación exclusivas de Zite ahora usan la capa Supabase.
- Se añadió una consulta específica para deduplicar el evento Purchase.
- La lógica de calificación usa el nombre de criterio `criterioDisposicionAInvertir`. Por compatibilidad temporal, el adaptador lo mapea a la columna heredada `criterio_presupuesto_usd200`; no representa un umbral monetario.
- Se eliminó el archivo `.env` versionado y se añadió `.env.example`. Los secretos deben configurarse en Lovable.

## Cambios que deben hacerse desde Lovable

Las instrucciones del proyecto indican que el esquema de base de datos y los tipos generados son administrados por Lovable. No editar manualmente `supabase/migrations/`, `drizzle/` ni archivos generados.

Antes de desplegar, pedir a Lovable que:
1. Verifique que existan las tablas `diagnosticos_whatsapp`, `clientes`, `sesiones_de_diagnostico`, `actividad_leads`, `user_roles` y `crm_allowed_emails`.
2. Verifique columnas, índices, funciones y trigger de asignación de rol administrador.
3. Cambie el nombre de la columna heredada `criterio_presupuesto_usd200` a `criterio_disposicion_a_invertir`, manteniendo los valores existentes.
4. Regenere los tipos de Supabase.
5. Compruebe RLS: las tablas operativas no deben ser accesibles directamente por usuarios anónimos; las funciones administrativas usan el cliente de servicio exclusivamente en servidor.

## Validación pendiente

- Instalar dependencias con el lockfile del proyecto y ejecutar build, lint y tests.
- Probar creación y expiración de sesiones.
- Probar calificación, estados pendiente/descartado/calificado y captura secuencial de los tres datos.
- Probar creación idempotente de clientes y diagnósticos.
- Probar edición de lead y negocio, actividad, seguimiento, pagos, Google Calendar, Zoom y notificaciones.
- Ejecutar pruebas E2E en una base de datos de staging.
- Importar datos de Zite con conteos y conciliación antes de cualquier cambio de dominio.

No cargar datos reales ni cambiar DNS hasta superar estas validaciones.
