# Migración desde Zite (en curso)
Hecho: base de datos (4 tablas + roles CRM), capa de datos, Google Calendar/Gmail vía conectores, IA (Claude Haiku vía Lovable AI), lógica copiada.
ClickUp:
- [ ] Sustituir avisos de Gmail por tareas en Ventas y sincronizar reservas/pagos.
- [ ] Verificar creación, actualizaciones y reintentos sin duplicados.
Pendiente:
- Arreglar imports de UI (@project/components → @/components) y errores de tipos
- listActivity/addActivity: usar listLeadActivity y autor = crmUserEmail
- Rutas: / (diagnóstico), /crm (admin), /auth, estilos y fuentes del original, GTM
- Limpieza de pre-reservas: ruta /api/public + programación cada minuto
- Verificar conexiones de Google Calendar y Zoom
- Importar registros exportados de Zite
