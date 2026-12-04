# Entrega técnica a Lovable — Ecoss Lead

## Objetivo

Completar la migración del diagnóstico comercial por WhatsApp y del CRM desde Zite a Lovable Cloud, conservando el comportamiento funcional existente. Este documento es el plan de ejecución para Lovable; no autoriza migrar datos reales ni cambiar producción.

## Estado real al entregar

- La aplicación Zite publicada sigue siendo la referencia de producción.
- El código de esta rama es una preparación de migración, no una versión validada para producción.
- No se han migrado datos reales.
- No se han configurado secretos de producción en Lovable.
- No se han ejecutado build, lint ni pruebas E2E en un entorno reproducible.
- No se debe fusionar esta rama a `main` ni desplegar a usuarios hasta superar las puertas de validación.

## Arquitectura objetivo

- Frontend y funciones de servidor: TanStack Start en Lovable.
- Base de datos y autenticación: Supabase administrado desde Lovable Cloud.
- Llamadas de Fernanda: `@lovable.dev/ai-gateway`, modelo `anthropic/claude-haiku-5-5`.
- Google Calendar y Gmail: conectores de Lovable mediante `src/lib/gateway.server.ts`.
- Zoom: OAuth Server-to-Server desde `src/lib/zoom.server.ts`.
- Código y control de versiones: GitHub.
- No reintroducir SDK, tablas ni endpoints de Zite en la nueva arquitectura.

## Reglas obligatorias del repositorio

1. Respetar `AGENTS.md`.
2. No crear ni editar manualmente `supabase/migrations/`, `drizzle/` ni archivos con encabezado auto-generado.
3. Los cambios de esquema deben ejecutarse desde Lovable y los tipos deben regenerarse desde la plataforma.
4. Nunca incluir secretos en el repositorio ni en código cliente.
5. Mantener las llamadas a modelos en Lovable AI Gateway.
6. No ejecutar operaciones destructivas, importar datos reales ni cambiar DNS durante la fase de preparación.

## Trabajo que debe realizar Lovable, en este orden

### Fase 1 — Inspección del proyecto y configuración

- Abrir el proyecto conectado a este repositorio y confirmar la rama conectada.
- Confirmar que el proyecto usa Lovable Cloud y que el backend Supabase corresponde a este proyecto.
- Revisar el árbol de archivos y respetar los cambios existentes; no regenerar ni reemplazar toda la aplicación.
- Configurar las variables listadas en `.env.example` desde Secrets / configuración de entorno. No copiar secretos a GitHub.
- Confirmar los valores públicos de Supabase para build del cliente y los valores de servidor para SSR.

### Fase 2 — Esquema y seguridad

Comparar el esquema real de Lovable Cloud con el modelo de datos que consume `src/lib/zite-db.config.ts` y las funciones del CRM/diagnóstico.

Tablas esperadas:
- `diagnosticos_whatsapp`
- `sesiones_de_diagnostico`
- `clientes`
- `actividad_leads`
- `user_roles`
- `crm_allowed_emails`

Verificar columnas usadas, tipos, valores nulos, defaults, índices, relaciones y funciones SQL. En particular:
- `diagnosticos_whatsapp.nombre_del_negocio` debe existir para almacenar el nombre del negocio capturado por Fernanda.
- `sesiones_de_diagnostico` debe almacenar los criterios de calificación, incluido el criterio lógico `criterioDisposicionAInvertir`.
- `actividad_leads.lead_ids` debe ser un arreglo UUID con índice GIN, porque las consultas usan `contains/overlaps`.
- `clientes.leads_ids` debe ser un arreglo UUID con índice GIN.
- `sesiones_de_diagnostico.lead_asociado_id` debe ser UUID y tener índice.
- `user_roles`, enum `app_role`, función `has_role`, trigger de asignación y lista `crm_allowed_emails` deben existir y estar protegidos.

La columna histórica `criterio_presupuesto_usd200` no debe interpretarse como un umbral de USD 200. La lógica comercial vigente evalúa disposición a invertir según el presupuesto del negocio. Diseñar una migración compatible que conserve los valores históricos y renombre o adapte la columna a `criterio_disposicion_a_invertir`. No borrar ni reinicializar registros.

Aplicar RLS de mínimo privilegio:
- Usuarios anónimos no deben leer ni escribir datos de leads, sesiones o actividad.
- El CRM solo debe ser accesible a usuarios autenticados con rol admin.
- Las operaciones con service role solo pueden ejecutarse en servidor.
- La lista de correos autorizados no debe ser legible por usuarios finales.
- Verificar que no existan políticas permisivas heredadas que anulen estas restricciones.

Después de cualquier cambio de esquema, regenerar los tipos Supabase desde Lovable. No editar `src/integrations/supabase/types.ts` a mano.

### Fase 3 — Adaptador de datos y funciones

Auditar el adaptador `src/lib/zite-db.server.ts` y todos sus consumidores. Confirmar que cada nombre lógico mapea a una tabla y columna reales. Revisar especialmente:
- consultas inversas de leads, clientes, sesiones y actividad;
- operaciones create/update/delete y manejo de errores;
- paginación y ordenamiento;
- UUID inválidos y registros inexistentes;
- deduplicación del evento Purchase;
- idempotencia de `submitDiagnostico`.

No dar por válida una consulta solo porque compile. Comparar cada consulta con el esquema real.

### Fase 4 — Reglas funcionales de Fernanda

Conservar estas reglas:
- Calificar negocios que venden productos físicos al consumidor final por WhatsApp/online.
- Excluir servicios profesionales, salud, educación, bienes raíces, software y productos digitales.
- Evaluar sector elegible, problema comercial concreto, disposición a invertir, autoridad/camino de aprobación y urgencia.
- No imponer un umbral fijo de USD 200.
- Estados comerciales independientes del estado técnico de sesión: `en_proceso`, `pendiente`, `calificado`, `descartado`, `proceso_confirmado`.
- Tras calificar y antes de entregar el diagnóstico, pedir secuencialmente nombre completo, WhatsApp internacional y nombre del negocio.
- Mostrar progreso `Dato 1 de 3`, `Dato 2 de 3`, `Dato 3 de 3`; no pedir los tres datos juntos ni repetir los ya guardados.
- `proceso_confirmado` solo después de guardar los tres datos.
- No ofrecer asesoría a leads descartados.
- El evento Lead se registra una sola vez cuando el diagnóstico se completa y califica. Purchase se registra por cada pago verificado, con deduplicación por operación/evento y no por bloqueo global del lead.

### Fase 5 — Integraciones

- AI Gateway: probar una llamada real controlada de Fernanda y validar streaming, uso de tokens, errores y timeout.
- Google Calendar: verificar lectura de disponibilidad, creación, actualización y cancelación de eventos mediante el conector habilitado.
- Gmail: verificar envío de notificaciones y manejo de fallos.
- Zoom: configurar los cuatro secretos `ZOOM_ACCOUNT_ID`, `ZOOM_CLIENT_ID`, `ZOOM_CLIENT_SECRET`, `ZOOM_HOST_EMAIL`; probar creación y cancelación de una reunión.
- Meta/Stape: auditar endpoint, autenticación, payload, consentimiento y deduplicación antes de habilitar eventos reales.
- Ninguna integración debe fallar silenciosamente ni filtrar secretos al cliente.

### Fase 6 — Pruebas y liberación

Ejecutar en staging, con datos sintéticos:
1. Instalación reproducible usando `bun.lock`.
2. `bun run lint`.
3. `bun run test`.
4. `bun run build`.
5. Smoke test de rutas públicas, login y CRM.
6. Pruebas de sesión nueva, expiración y reanudación.
7. Pruebas de calificación, pendiente, descarte y confirmación.
8. Pruebas de captura secuencial y persistencia de los tres datos.
9. Pruebas de creación y edición de lead, negocio, actividad, seguimiento y pagos.
10. Pruebas de autorización: usuario anónimo, usuario autenticado sin rol y administrador.
11. Pruebas de cada integración.
12. Prueba de idempotencia y doble envío.
13. Conciliación de conteos y registros antes/después de una importación de prueba.

Solo después de aprobación explícita:
- planificar exportación/importación de Zite;
- hacer backup y conciliación;
- ejecutar migración de datos en ventana controlada;
- validar el nuevo entorno;
- decidir cambio de dominio y retirada de Zite.

## Hallazgos abiertos que no deben ocultarse

- El adaptador Supabase todavía necesita contrastarse contra el esquema desplegado.
- Las consultas de actividad dependen de `actividad_leads.lead_ids` como arreglo UUID.
- El campo de nombre del negocio debe verificarse en la tabla de diagnósticos.
- Los tipos Supabase son generados y no se deben editar manualmente.
- La configuración de Zoom ya se está trasladando a secretos, pero requiere configuración y prueba en Lovable.
- No hay evidencia de build, lint ni E2E exitosos en esta rama.

## Resultado que debe entregar Lovable

Antes de cualquier despliegue, devolver:
- diferencias exactas entre esquema actual y esquema requerido;
- cambios de esquema aplicados y tipos regenerados;
- lista de Secrets configurados por nombre (nunca mostrar valores);
- resultado de build, lint y pruebas;
- matriz de permisos/RLS probada;
- lista de integraciones verificadas;
- riesgos restantes y plan de migración de datos.

No marcar la migración como completada mientras exista una prueba crítica fallida.
