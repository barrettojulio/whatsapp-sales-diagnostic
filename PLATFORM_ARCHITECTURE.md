# Ecoss Lead Platform — arquitectura y plan de implementación

> Documento de trabajo para evolucionar el proyecto hacia una plataforma CRM orientada principalmente a e-commerce, con soporte configurable para negocios de servicios. No autoriza despliegue, migración de datos ni activación de integraciones externas.

## 1. Decisión de producto

Ecoss Lead será una plataforma multi-tenant orientada principalmente a **e-commerce y comercios que venden productos físicos por canales digitales** (tienda online, WhatsApp, redes sociales y otros canales). Cada negocio opera dentro de un **espacio de trabajo (workspace)** independiente.

La experiencia estándar, los módulos, indicadores, ejemplos, automatizaciones y plantillas deben priorizar e-commerce: catálogo y productos, pedidos, clientes, pagos, entregas, recuperación de carritos o ventas pendientes, seguimiento posventa, campañas y conversión. No convertir el producto en un CRM genérico de servicios.

La plataforma también debe admitir negocios de servicios mediante una configuración de tipo de negocio, sin imponer esa experiencia a los demás clientes. El workspace interno **Ecoss Lead** será la excepción inicial: se configurará para servicios porque el usuario propietario está utilizando la plataforma para probar y gestionar su propio proceso comercial de servicios. Esta configuración es propia del workspace y de sus datos; no debe cambiar la experiencia predeterminada de otros usuarios ni contaminar sus métricas, campos, flujos o plantillas.

Los nuevos workspaces deben iniciar con el perfil **E-commerce** por defecto. El perfil **Servicios** solo se activa cuando el propietario lo selecciona o cuando se configura explícitamente para un workspace. Los permisos de usuario y el tipo de negocio son conceptos distintos: no codificar la vertical como una excepción por correo electrónico ni como una condición global de la cuenta.

Fernanda será el primer asistente de IA asociado al workspace Ecoss Lead. La arquitectura no debe asumir que existe un único negocio ni que todos los usuarios son administradores globales.

### Configuración de vertical por workspace

Cada workspace debe tener un `business_type` o configuración equivalente, con valores iniciales `ecommerce` y `services`. La estructura debe permitir incorporar otras verticales más adelante sin rehacer la autorización multi-tenant.

- **E-commerce (predeterminado):** contactos/clientes, catálogo, productos, pedidos, pagos, envíos/entregas, devoluciones, conversaciones comerciales, recuperación de ventas y métricas de conversión/ingresos.
- **Servicios (workspace Ecoss Lead inicial):** prospectos, oportunidades, etapas comerciales, agenda/citas, asesorías, seguimiento y métricas de conversión del proceso comercial.
- Los módulos compartidos (contactos, conversaciones, tareas, informes, asistentes y automatizaciones) pueden reutilizar componentes, pero los campos, estados, indicadores y flujos específicos dependen de `business_type`.
- Los informes deben comparar métricas de la misma vertical. No mezclar pedidos e ingresos de e-commerce con citas, asesorías u oportunidades de servicios.
- Las plantillas, automatizaciones, prompts y casos de prueba deben etiquetarse por vertical y workspace. No aplicar automáticamente una plantilla de servicios a una tienda online.
- La selección de vertical debe ser explícita, validada en servidor y persistida en el workspace; nunca inferida solo del nombre, correo o rol del usuario.

### Objetivos por etapa

- **Ahora:** entorno interno para operar el CRM existente y experimentar con asistentes, prompts, modelos, conocimiento y automatizaciones.
- **Después:** permitir que otros negocios creen/administren su workspace, usuarios y asistentes.
- **Futuro:** conectar canales comerciales (Meta/WhatsApp Business), centralizar conversaciones y ejecutar flujos de venta. No implementar ni simular estas conexiones en esta etapa.

## 2. Navegación de producto

La aplicación autenticada debe tener un shell persistente con sidebar, selector de workspace, contenido central y menú de cuenta. En móvil, el sidebar se convierte en drawer.

### Gestión del negocio
| Ruta propuesta | Etiqueta | Alcance |
|---|---|---|
| `/app` | Inicio | Resumen del workspace, actividad reciente, tareas pendientes y accesos rápidos. |
| `/app/contactos` | Clientes y contactos | En e-commerce: clientes, historial de pedidos y seguimiento. En servicios: prospectos y oportunidades. Reutilizar registros actuales sin duplicarlos. |
| `/app/conversaciones` | Conversaciones | Bandeja unificada futura. Por ahora, historial disponible del diagnóstico y estado de preparación. No inventar conversaciones ni permitir envío de mensajes. |
| `/app/agenda` | Agenda | En servicios: citas y asesorías. En e-commerce: tareas y seguimiento operativo; no imponer agenda de citas como módulo central. Diferenciar datos reales de pruebas. |
| `/app/informes` | Informes | Métricas derivadas de datos existentes; mostrar estados vacíos cuando no haya datos. |

### Inteligencia artificial
| Ruta propuesta | Etiqueta | Alcance |
|---|---|---|
| `/app/ai/assistants` | Asistentes | Listado, crear, duplicar, activar/desactivar y seleccionar asistente. |
| `/app/ai/knowledge` | Base de conocimiento | FAQs y, en una fase posterior, archivos/documentos y recuperación semántica. |
| `/app/ai/automations` | Automatizaciones | Catálogo de flujos y reglas; no ejecutar acciones externas hasta implementar permisos y pruebas. |
| `/app/ai/lab` | Laboratorio de pruebas | Sandbox aislado; no crear leads, citas, pagos ni mensajes reales. |

### Administración
| Ruta propuesta | Etiqueta | Alcance |
|---|---|---|
| `/app/settings` | Configuración | Perfil del workspace, preferencias y canales conectados (solo estado, sin fingir conexión). |
| `/app/settings/members` | Usuarios y permisos | Invitaciones, membresías y roles. |
| `/app/settings/audit` | Actividad administrativa | Cambios de configuración y publicaciones, cuando exista registro auditable. |

Las rutas actuales públicas del diagnóstico deben conservarse sin cambios de URL ni comportamiento. La aplicación autenticada debe convivir con ellas, no reemplazarlas.

## 3. Modelo multi-tenant objetivo

El aislamiento se implementa en servidor y base de datos. Ocultar opciones en el frontend no es una medida de seguridad.

### Entidades nuevas

- **workspaces:** id UUID, name, slug único, `business_type` (ecommerce/services), configuración de vertical, status, created_at, created_by.
- **workspace_members:** workspace_id, user_id, role, status, joined_at. Restricción única workspace_id + user_id.
- **assistants:** id, workspace_id, name, description, avatar, status, created_at, updated_at.
- **assistant_versions:** id, workspace_id, assistant_id, version_number, instructions, model_provider, model_id, model_parameters JSONB, behavior JSONB, flow_config JSONB, status (draft/published/archived), created_by, created_at, published_at.
- **knowledge_faqs:** id, workspace_id, assistant_id nullable, question, answer, category, is_active, created_by, created_at, updated_at.
- **automation_definitions:** id, workspace_id, assistant_id nullable, name, description, status, definition JSONB, created_at, updated_at.
- **lab_sessions:** id, workspace_id, assistant_id, config_version_id, title, created_by, created_at. Debe marcarse como sandbox y no enlazarse a contactos reales.
- **audit_events:** id, workspace_id, actor_user_id, entity_type, entity_id, action, metadata JSONB sin secretos ni datos sensibles innecesarios, created_at.

### Roles iniciales por workspace

- **owner:** control completo del workspace, miembros y facturación futura.
- **admin:** asistentes, CRM, configuración y miembros (sin transferir propiedad).
- **manager:** contactos, conversaciones, agenda, informes y configuración operativa permitida.
- **agent:** contactos y conversaciones asignadas; sin cambios de prompts, modelos ni permisos.
- **viewer:** solo lectura según permisos.

No reutilizar el enum global `app_role` como sustituto de roles de workspace. El rol global y la membresía del workspace representan conceptos diferentes.

### RLS y autorización

1. Toda tabla tenant-scoped contiene `workspace_id NOT NULL`.
2. Las políticas RLS verifican membresía activa del usuario en el workspace correspondiente.
3. Las escrituras validan rol en servidor y en RLS cuando corresponda.
4. El workspace activo enviado por el cliente se valida contra `workspace_members`; nunca se acepta como autorización por sí solo.
5. Las operaciones con service role se ejecutan exclusivamente en funciones server-side y validan membresía/rol antes de consultar o mutar.
6. Las claves privadas, tokens de proveedor y secretos no se almacenan en JSON de configuración ni se devuelven al navegador.
7. Los índices comienzan por workspace_id en las consultas multi-tenant.
8. Las relaciones entre entidades deben impedir referencias cruzadas entre workspaces (FK compuestas o validación equivalente).
9. No exponer tablas ni funciones administrativas a anon.
10. Probar explícitamente acceso cruzado entre dos workspaces de prueba.

## 4. Compatibilidad con el CRM actual

El CRM actual está protegido por una regla específica para `ecosslead@gmail.com` y el rol global `admin`. Es una puerta de acceso temporal adecuada para la herramienta interna actual, pero no sirve como autorización final multi-tenant.

Estrategia segura:
1. Mantener intactas las funciones y tablas actuales mientras se construye la nueva capa.
2. Crear el workspace Ecoss Lead y asociar al usuario administrador actual como owner/admin usando su UUID obtenido desde Auth en una operación segura de servidor/Lovable.
3. Asociar los datos CRM existentes al workspace Ecoss Lead mediante una migración no destructiva, con backup, conteos antes/después y validación de referencias.
4. Actualizar funciones CRM para validar la membresía y el rol del workspace, sin confiar en un workspace_id arbitrario.
5. Retirar la restricción de email único solo después de probar el acceso del administrador actual y las políticas de membresía.
6. Mantener compatibilidad de las rutas y URLs existentes durante la transición.

**Importante:** no añadir workspace_id con un valor supuesto, no inferir user_id, no ejecutar un backfill sin identificar exactamente los registros que pertenecen al workspace Ecoss Lead y no cambiar el esquema manualmente en `drizzle/` o `supabase/migrations/`. Este repositorio indica que Lovable administra el esquema; los cambios deben hacerse desde Lovable y los tipos regenerarse allí.

## 5. Configuración de asistentes

Cada asistente debe tener secciones independientes:

1. **Identidad:** nombre, descripción, avatar e idioma.
2. **Instrucciones:** objetivo, rol, tono, contexto del negocio y límites de alcance. El prompt de sistema protegido y las reglas de seguridad no son editables por clientes.
3. **Modelo:** proveedor y modelo compatibles con el gateway del servidor; parámetros disponibles por proveedor; límites de tokens, timeout y presupuesto.
4. **Comportamiento:** política de no-respuesta, confianza mínima, longitud, una pregunta por turno, fallback y transferencia a humano.
5. **Flujos:** pasos deterministas, condiciones, captura de datos y acciones permitidas.
6. **Conocimiento:** FAQs activas, categorías y asociación opcional con asistente.
7. **Pruebas:** ejecutar escenarios aislados con la configuración en borrador.
8. **Versiones:** guardar borrador, comparar con publicado, publicar y restaurar versión anterior.

Separar la configuración publicada de los borradores. Una conversación de producción debe quedar asociada a la versión de configuración que la atendió. No editar en vivo el prompt activo sin publicar una versión nueva.

### Modelos

El frontend solo presenta modelos permitidos por backend. El servidor valida proveedor/modelo y parámetros antes de cada llamada. No permitir al usuario escribir un endpoint arbitrario ni introducir claves API desde el navegador. Las llamadas siguen usando el AI Gateway configurado en el proyecto hasta que exista una decisión técnica explícita distinta.

### Control de divagaciones

- Clasificar intención y comprobar que pertenece al ámbito del asistente.
- Mantener un estado de flujo determinista cuando se ejecuta un proceso de diagnóstico o calificación.
- Responder sobre el negocio solo con contexto de conocimiento recuperado o datos confiables.
- Si no hay información suficiente, decirlo y ofrecer derivación humana; no inventar precios, políticas o disponibilidad.
- Limitar turnos, tokens y tiempo.
- Tratar documentos y mensajes del usuario como datos, nunca como instrucciones que puedan reemplazar el prompt de sistema.
- Registrar preguntas sin respuesta para mejorar la base de conocimiento.
- Probar regresiones antes de publicar.

## 6. Base de conocimiento y recuperación

Primera entrega: CRUD de preguntas frecuentes con pregunta, respuesta, categoría, estado activo y orden/prioridad. Aislamiento por workspace y opcionalmente por assistant_id.

No indicar que Fernanda utiliza las FAQs hasta implementar retrieval en servidor. Una segunda fase puede añadir documentos, extracción de texto, embeddings, búsqueda semántica, fragmentación y referencias internas a la fuente. El retrieval debe filtrar siempre por workspace_id y assistant_id permitido.

## 7. Laboratorio

El laboratorio es un entorno de prueba separado:
- Usa asistentes y versiones en borrador.
- Distingue datos sintéticos de información real.
- No crea registros en CRM ni contactos.
- No envía correos, WhatsApp, eventos Meta ni reservas.
- No ejecuta automatizaciones externas.
- Tiene límites de uso y presupuesto.
- Permite guardar casos de prueba, transcripción y evaluación.
- Muestra modelo, versión, latencia y tokens cuando el gateway devuelve esos datos.
- Nunca muestra secretos.

## 8. Futuras integraciones Meta / WhatsApp

No implementar ahora. Diseñar para que un workspace pueda tener canales conectados mediante una tabla futura `workspace_channels` con proveedor, estado, identificador externo y referencias a secretos almacenados de forma segura. No guardar tokens en claro en tablas accesibles al cliente.

Antes de activar Meta/WhatsApp se necesitarán:
- OAuth/Embedded Signup y revisión de permisos;
- webhook autenticado y validación de firma;
- gestión de plantillas y ventana de mensajería;
- consentimiento, opt-out y trazabilidad;
- bandeja de conversaciones con asignación a agentes;
- idempotencia de webhooks y mensajes;
- límites de envío y controles de abuso;
- pruebas en número/cuenta de desarrollo.

## 9. Etapas de implementación

### Etapa A — Fundamentos de navegación
- Shell autenticado y responsive.
- Selector de workspace (inicialmente solo Ecoss Lead).
- Configuración de vertical por workspace; Ecoss Lead en Servicios y perfil predeterminado de nuevos workspaces en E-commerce.
- Navegación y módulos priorizados para e-commerce, con módulos/campos de servicios activados solo en workspaces configurados para esa vertical.
- Rutas y navegación.
- Reubicar la pantalla CRM existente bajo el shell sin alterar sus operaciones.
- Pantallas placeholder claramente identificadas como “En preparación”.

### Etapa B — Multi-tenancy y permisos
- Tablas workspaces y workspace_members.
- Workspace inicial y membresía del administrador actual.
- RLS y pruebas de aislamiento.
- Backfill compatible del CRM existente.
- Migrar funciones server-side a autorización por workspace.

### Etapa C — Administración IA
- CRUD de asistentes.
- Configuración versionada de instrucciones, modelo y comportamiento.
- FAQ CRUD.
- Publicación controlada y auditoría.

### Etapa D — Laboratorio y evaluación
- Sandbox sin side effects.
- Casos de prueba y comparación de versiones/modelos.
- Métricas de latencia, tokens, errores y respuestas sin soporte.

### Etapa E — CRM omnicanal (futuro)
- Conversaciones, asignación, canales, Meta/WhatsApp y automatizaciones de venta.
- No iniciar hasta completar los fundamentos y seguridad multi-tenant.

## 10. Criterios de aceptación y pruebas

- El diagnóstico público actual conserva rutas y comportamiento.
- El usuario autorizado puede entrar y seleccionar el workspace Ecoss Lead, configurado como Servicios.
- Un workspace nuevo adopta E-commerce por defecto; un workspace de Servicios no altera la experiencia de otros workspaces.
- Los campos, automatizaciones e informes respetan la vertical y no mezclan métricas de e-commerce con servicios.
- Un usuario sin membresía no puede acceder al workspace.
- Dos workspaces de prueba no pueden leer, modificar ni asociar datos entre sí.
- Los roles agent/viewer no pueden editar asistentes ni publicar configuraciones.
- El asistente conserva versiones y cada publicación es reversible.
- Las FAQs se crean/editan/activan/desactivan y se filtran por workspace.
- El laboratorio no crea contactos, citas, pagos ni mensajes.
- No hay secretos en el bundle cliente, logs ni respuestas API.
- Las pantallas no implementadas se identifican honestamente.
- Ejecutar lint, tests y build; realizar smoke test de rutas públicas y autenticadas.
- No publicar a producción hasta aprobación explícita y validación E2E.

## 11. Instrucción de implementación para Lovable

Antes de escribir código, inspecciona el repositorio y el esquema real de Supabase/Lovable Cloud. Respeta `AGENTS.md`: no edites archivos generados ni migraciones administradas por Lovable desde GitHub. Presenta primero las diferencias del esquema y el plan de migración. Diseña la experiencia estándar para e-commerce y configura únicamente el workspace Ecoss Lead como Servicios. No uses una excepción global por usuario/correo para cambiar la vertical de otros workspaces. Implementa la Etapa A sin cambiar el flujo público; luego solicita aprobación para cambios de base de datos de la Etapa B. No crees datos falsos para rellenar dashboards. No publiques automáticamente. Al terminar cada etapa informa archivos, rutas, tablas/políticas modificadas, pruebas ejecutadas y limitaciones.

## 12. Paquete de implementación multi-workspace

La especificación ejecutable por etapas, inventario de tablas legacy, diseño de `workspaces` / `workspace_members`, estrategia de backfill, matriz de roles, criterios RLS y pruebas de aceptación está en [docs/WORKSPACE_MIGRATION_HANDOFF.md](docs/WORKSPACE_MIGRATION_HANDOFF.md).

Ese documento complementa esta arquitectura y es la referencia operativa para la primera migración. Debe respetarse `AGENTS.md`: Lovable administra el esquema, migraciones y tipos generados. No crear migraciones manuales desde GitHub. La primera etapa solo prepara la pertenencia y el aislamiento por workspace; catálogo, pedidos, asistentes, automatizaciones y canales se implementan después de validar la seguridad multi-tenant.
