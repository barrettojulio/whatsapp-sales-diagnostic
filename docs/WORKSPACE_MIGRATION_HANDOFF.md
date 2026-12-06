# Implementación multi-workspace — paquete de preparación para Lovable

> Estado: especificación técnica preparada manualmente en GitHub. No contiene migraciones ejecutables ni cambia la base de datos. Lovable debe implementar y validar el esquema desde su editor.

## 1. Objetivo

Evolucionar el CRM actual a una plataforma multi-tenant, con E-commerce como vertical predeterminada y Servicios como configuración del workspace interno Ecoss Lead.

- Workspace inicial: `ecoss-lead`, `business_type = services`.
- Nuevos workspaces: `business_type = ecommerce` por defecto.
- El tipo de negocio pertenece al workspace. Nunca se determina por email, usuario o rol.
- Mantener operativos el diagnóstico público de Fernanda, agenda, Google Calendar, Zoom, ClickUp y CRM durante toda la transición.
- No borrar tablas, columnas, registros ni restricciones legacy en esta primera etapa.

## 2. Inventario confirmado de base de datos

La inspección de Lovable Cloud del 6 de diciembre de 2026 confirmó estas seis tablas de negocio/control existentes:

| Tabla | Filas observadas | Decisión |
|---|---:|---|
| `diagnosticos_whatsapp` | 0 | Conservar: registro de diagnósticos y leads. |
| `sesiones_de_diagnostico` | 34 | Conservar: sesiones activas, expiración y reservas. |
| `clientes` | 0 | Conservar: datos de clientes relacionados con leads. |
| `actividad_leads` | 0 | Conservar: historial y eventos del CRM. |
| `user_roles` | 1 | Conservar: rol global legacy utilizado por la autorización actual. |
| `crm_allowed_emails` | 1 | Conservar: lista de autorización consumida por la función `grant_crm_admin` y su trigger. |

Las tablas vacías no se consideran obsoletas: el código todavía las consulta o escribe. No eliminar ninguna de ellas.

La inspección también encontró que el proyecto usa una capa de datos server-side y que el CRM sigue protegido por `assertCrmAccess` / `requireCrmAdmin`. Estas protecciones deben mantenerse hasta que la autorización por workspace esté implementada y probada.

## 3. Reglas del repositorio

Antes de implementar, leer `AGENTS.md`.

- Lovable administra el esquema. Crear y aplicar cambios de tablas, columnas, constraints, índices, funciones SQL, triggers y RLS desde Lovable.
- No editar manualmente `drizzle/`, `supabase/migrations/` ni archivos generados.
- No editar tipos Supabase generados a mano.
- No publicar el proyecto automáticamente.
- No introducir secretos en GitHub ni en el bundle del navegador.
- No sustituir ni reescribir el diagnóstico público para implementar el CRM.
- Trabajar sobre `main`, sin ramas de migración paralelas, salvo que el propietario cambie esa instrucción.

## 4. Modelo de datos — etapa inicial

### 4.1 `workspaces`

Campos mínimos propuestos:

| Campo | Tipo lógico | Reglas |
|---|---|---|
| `id` | UUID | PK, generado por servidor. |
| `name` | text | Obligatorio, no vacío. |
| `slug` | text | Obligatorio, único, normalizado. |
| `business_type` | enum/text restringido | Solo `ecommerce` o `services`; default `ecommerce`. |
| `created_at` | timestamptz | Default servidor. |
| `updated_at` | timestamptz | Actualizado en cambios. |

No añadir todavía facturación, planes, límites comerciales ni canales conectados: requieren decisiones de producto y seguridad separadas.

### 4.2 `workspace_members`

| Campo | Tipo lógico | Reglas |
|---|---|---|
| `id` | UUID | PK. |
| `workspace_id` | UUID | FK a workspaces, cascade solo tras validar política de borrado. |
| `user_id` | UUID | FK a auth.users. |
| `role` | enum/text restringido | owner, admin, manager, agent, viewer. |
| `created_at` | timestamptz | Default servidor. |

Restricciones:
- Unique (`workspace_id`, `user_id`).
- Índice por `user_id` y por `workspace_id`.
- No permitir que un usuario se asigne a sí mismo una membresía o eleve su rol.
- La creación inicial de owner debe ser una operación administrativa segura del servidor/migración, no una política pública.

### 4.3 Relación gradual con tablas actuales

Añadir inicialmente `workspace_id` nullable a:

- `diagnosticos_whatsapp`
- `sesiones_de_diagnostico`
- `clientes`
- `actividad_leads`

Añadir FK e índices. Mantener nullable durante la compatibilidad legacy. No cambiar todavía los tipos, nombres o semántica de columnas existentes.

Después de crear el workspace Ecoss Lead:
1. Identificar el usuario Auth por coincidencia exacta y única del email autorizado `ecosslead@gmail.com`; obtener su UUID desde Auth, nunca inventarlo.
2. Crear la membresía owner solo si se identificó un único usuario.
3. Asignar al workspace Ecoss Lead todos los registros legacy existentes de las cuatro tablas, preservando IDs y relaciones.
4. Verificar conteos antes/después y que no queden registros sin asignar.
5. No promover todavía `workspace_id` a NOT NULL hasta que todas las funciones de servidor estén migradas.

La creación del workspace y backfill deben ser idempotentes: volver a ejecutar no crea duplicados ni reasigna datos a otro tenant.

## 5. Seguridad y RLS

### 5.1 Principios

- El aislamiento de tenants se aplica en base de datos y servidor, no solo en la UI.
- Un `workspace_id` enviado por el cliente no demuestra membresía.
- Toda función de servidor debe validar el usuario autenticado, la membresía y el rol requerido antes de acceder o mutar datos.
- Las operaciones con service role son exclusivamente server-side y deben validar autorización explícitamente.
- No habilitar acceso anon a workspaces, miembros ni datos CRM.
- Evitar políticas RLS recursivas. Si se usan funciones auxiliares `SECURITY DEFINER`, fijar `search_path`, restringir EXECUTE y revisar cuidadosamente el propietario/privilegios.
- No permitir que usuarios ordinarios inserten o actualicen su propio rol.
- Los roles globales legacy no sustituyen la membresía de workspace.

### 5.2 Matriz mínima de permisos

| Acción | owner | admin | manager | agent | viewer |
|---|---:|---:|---:|---:|---:|
| Leer workspace | Sí | Sí | Sí | Sí | Sí |
| Editar configuración general | Sí | Sí | No | No | No |
| Ver miembros | Sí | Sí | Según política | No | No |
| Invitar/gestionar miembros | Sí | Sí | No | No | No |
| Cambiar/transferir owner | Flujo especial | No | No | No | No |
| Operación comercial | Sí | Sí | Sí | Asignados | Lectura |
| Editar asistentes y publicar prompts | Sí | Sí | No | No | No |
| Administrar roles | Sí | Sí, excepto owner | No | No | No |

La matriz debe aplicarse en funciones de servidor y RLS, no solo ocultando botones.

### 5.3 Migración de autorización sin interrupción

- Mantener `assertCrmAccess`, `requireCrmAdmin`, `user_roles` y `crm_allowed_emails` intactos durante la primera migración.
- Una vez creada y validada la membresía owner, migrar cada función CRM a un helper de autorización por workspace.
- Mantener una ruta de compatibilidad mientras se prueban ambas autorizaciones.
- Solo retirar la restricción legacy de email/rol en una fase posterior, después de probar login, acceso, permisos y aislamiento.
- No modificar las rutas públicas ni exigir autenticación para el diagnóstico de Fernanda.

## 6. Separación de verticales

### E-commerce (default)
Experiencia principal para nuevos negocios: productos, catálogo, clientes, pedidos, líneas de pedido, pagos, entregas/envíos, devoluciones, conversaciones, recuperación de ventas y métricas de conversión e ingresos.

### Servicios (Ecoss Lead)
Prospectos, oportunidades, etapas comerciales, agenda/citas, asesorías, seguimiento y métricas del proceso comercial.

No reutilizar una misma métrica con significados distintos. Los dashboards deben filtrar por `business_type` y mostrar estados vacíos cuando no haya datos reales. No crear pedidos, productos ni ingresos ficticios para rellenar la interfaz.

## 7. Orden de implementación para Lovable

### Paso A — inspección
- Revisar esquema real, constraints, índices, funciones, triggers, grants y políticas RLS.
- Comparar con el adaptador actual y sus consultas.
- Confirmar que las seis tablas legacy siguen intactas.
- Presentar cualquier discrepancia antes de aplicar cambios.

### Paso B — base multi-tenant
- Crear `workspaces` y `workspace_members`.
- Añadir `workspace_id` nullable y FK/índices a las cuatro tablas de negocio indicadas.
- Crear workspace Ecoss Lead como Services.
- Crear membresía owner solo si el usuario Auth se identifica sin ambigüedad.
- Backfill de registros legacy.
- Crear y probar RLS sin abrir datos a anon.

### Paso C — compatibilidad y aplicación
- Regenerar tipos mediante Lovable.
- Crear helper server-side de contexto de workspace y autorización.
- Mantener el CRM actual funcionando con el acceso legacy mientras se migran funciones una por una.
- Añadir selección de workspace solo cuando el usuario tenga membresía válida.
- No activar creación libre de workspaces hasta completar validación de permisos y onboarding.

### Paso D — validación
- Build, lint y tests del proyecto.
- Smoke test del diagnóstico público y de las rutas autenticadas.
- Usuario A no puede leer/modificar datos de workspace B.
- Usuario sin membresía no puede leer workspace ni sus miembros.
- Agent/viewer no pueden cambiar roles ni editar configuración del asistente.
- Usuario owner puede administrar su workspace.
- Repetir backfill no duplica ni pierde registros.
- Validar que Google Calendar, Zoom, ClickUp, pagos y reservas no se rompen.

## 8. Pruebas de seguridad obligatorias

Usar dos workspaces de prueba y al menos dos usuarios:
1. Usuario A, miembro de workspace A.
2. Usuario B, miembro de workspace B.
3. Usuario C, sin membresía.

Comprobar con JWT de usuario, no solo con service role:
- A no lista ni lee workspace B.
- A no puede insertar un registro asignándolo a B.
- A no puede cambiar su workspace_id a B.
- C no puede leer workspaces ni membresías.
- Agent no puede invitar miembros ni elevar rol.
- Viewer no puede escribir datos.
- Admin no puede transferir owner.
- La función administrativa de backfill no es invocable por anon/authenticated.
- Las políticas no permiten acceso accidental por OR entre políticas permisivas heredadas.

## 9. No incluido en esta etapa

No crear todavía tablas de productos, pedidos, pagos, envíos, asistentes, versiones, FAQs, automatizaciones, canales o laboratorio. Primero debe estar estable la pertenencia al workspace y el aislamiento. Esas entidades futuras deberán nacer tenant-scoped, con FK/índices y RLS desde su primera migración.

No conectar Meta/WhatsApp ni activar envío de mensajes. No rediseñar el CRM ni modificar la lógica de Fernanda en esta fase.

## 10. Definición de terminado

La etapa no se considera terminada hasta que Lovable entregue:
- lista de migraciones aplicadas;
- esquema final y constraints;
- conteos legacy antes/después;
- workspace Ecoss Lead y membresía owner confirmados;
- matriz de RLS con pruebas positivas y negativas;
- tipos regenerados;
- build, lint y tests;
- smoke test de diagnóstico público, CRM y reservas;
- lista de archivos modificados y riesgos pendientes.

No publicar a producción sin aprobación explícita.

## 11. Hallazgos de código que condicionan la migración

Inspección adicional de `src/lib/zite-db.config.ts`, `src/lib/zite-db.server.ts`, `src/lib/crm-auth.ts`, `src/integrations/supabase/auth-middleware.ts`, `createSession.functions.ts` y `submitDiagnostico.functions.ts`:

### 11.1 Mapa real de persistencia

- `diagnosticosWhatsApp` → `diagnosticos_whatsapp`.
- `sesionesDeDiagnostico` → `sesiones_de_diagnostico`.
- `clientes` → `clientes`; la relación con diagnósticos se guarda en `clientes.leads_ids`.
- `actividadLeads` → `actividad_leads`; la relación usa `lead_ids`.
- La columna lógica `criterioDisposicionAInvertir` se mapea a la columna histórica `criterio_presupuesto_usd200`. No renombrar ni eliminar sin una migración compatible del adaptador.
- El nombre comercial capturado por Fernanda se guarda en `clientes.negocio`; no asumir que existe `diagnosticos_whatsapp.nombre_del_negocio` sin volver a comprobar el esquema y el código desplegado.

### 11.2 El adaptador actual no aplica aislamiento por workspace

`src/lib/zite-db.server.ts` consulta y modifica las tablas mediante `supabaseAdmin`. No filtra por `workspace_id` ni valida membresía; las funciones que lo consumen dependen de la validación de negocio de cada endpoint. Por tanto, añadir la columna `workspace_id` por sí solo NO crea aislamiento multi-tenant.

Antes de habilitar un segundo workspace o permitir usuarios externos:
- Crear un contexto de workspace confiable en servidor.
- Validar la membresía en cada función autenticada.
- Añadir filtros de workspace a cada consulta y escritura.
- Revisar especialmente `findOne`, `findAll`, `update`, `delete` y las consultas inversas de `attachInverse`.
- Evitar que un ID de registro de otro workspace pueda recuperarse o modificarse aunque el cliente conozca el UUID.
- Mantener los endpoints públicos del diagnóstico separados del CRM autenticado. Su autorización actual se basa en token aleatorio de sesión y reglas de negocio, no en membresía de usuario.

No cambiar globalmente el adaptador para exigir sesión de usuario: el diagnóstico público de Fernanda crea y recupera sesiones sin login. Implementar un contexto explícito que diferencie el flujo público de diagnóstico (workspace Ecoss Lead fijo del lado servidor) de las operaciones autenticadas del CRM (workspace validado por membresía).

### 11.3 Restricción de CRM actual

`src/lib/crm-auth.ts` comprueba el email exacto `ecosslead@gmail.com` y el RPC `has_role` con rol `admin`. `requireSupabaseAuth` valida JWT y obtiene el `userId`. No reemplazar esta puerta hasta que el nuevo helper de membresía esté probado en todas las funciones CRM.

### 11.4 Reglas para endpoints públicos

- `createSession.functions.ts` crea sesiones mediante el cliente admin y aplica un límite global de sesiones activas/recientes. No debe confiar en un `workspace_id` enviado por navegador.
- `submitDiagnostico.functions.ts` valida token, expiración, estado, calificación y datos confirmados antes de crear cliente/diagnóstico. Mantener estas validaciones y la idempotencia.
- Las sesiones y leads originados por la página pública actual deben asignarse al workspace Ecoss Lead desde el servidor, sin permitir que el usuario anónimo elija un tenant.
- Mantener la política de abuso/rate limiting y la expiración de sesiones; no hacer públicas las tablas para resolver la escritura de formularios.
- Probar reanudación de sesión, doble envío, reservas pendientes y confirmadas tras añadir el tenant scope.

Estos puntos son bloqueantes para activar workspaces de terceros. La primera migración de base de datos puede ser aditiva, pero no se debe dar acceso a nuevos usuarios hasta completar la migración del adaptador y de todas las funciones.
