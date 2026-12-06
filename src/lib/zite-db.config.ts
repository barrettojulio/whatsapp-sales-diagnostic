// Maps the original Zite field names to Lovable Cloud columns.
export const TABLES = {
 "diagnosticosWhatsApp": {
  "table": "diagnosticos_whatsapp",
  "cols": {
   "clickupTaskId": "clickup_task_id",
   "clickupSyncError": "clickup_sync_error",
   "clickupBookingDetails": "clickup_booking_details",
   "numero": "numero",
   "fecha": "fecha",
   "vendePorWhatsApp": "vende_por_whats_app",
   "tipoDeWhatsApp": "tipo_de_whats_app",
   "comoMuestraProductos": "como_muestra_productos",
   "gestionDeConversaciones": "gestion_de_conversaciones",
   "inversionEnPublicidad": "inversion_en_publicidad",
   "disposicionAInvertir": "disposicion_a_invertir",
   "nombresCompletos": "nombres_completos",
   "whatsApp": "whats_app",
   "correo": "correo",
   "ciudad": "ciudad",
   "comentariosAdicionales": "comentarios_adicionales",
   "etapaDeCompra": "etapa_de_compra",
   "califica": "califica",
   "conversacionDelChat": "conversacion_del_chat",
   "resumenDelLead": "resumen_del_lead",
   "diagnosticoPersonalizado": "diagnostico_personalizado",
   "origen": "origen",
   "citaAgendada": "cita_agendada",
   "contactado": "contactado",
   "etapaCrm": "etapa_crm",
   "proximoSeguimiento": "proximo_seguimiento",
   "valorEstimado": "valor_estimado",
   "sector": "sector",
   "nivelesActuales": "niveles_actuales",
   "nivelRecomendado": "nivel_recomendado",
   "plataformaDeTienda": "plataforma_de_tienda",
   "crmQueUsa": "crm_que_usa",
   "inversionEnPublicidadChat": "inversion_en_publicidad_chat",
   "conoceSuCostoPorCompra": "conoce_su_costo_por_compra",
   "costoPorCompraReportado": "costo_por_compra_reportado",
   "metaMuestraComprasAtribuidas": "meta_muestra_compras_atribuidas",
   "problemaComercialConcreto": "problema_comercial_concreto",
   "tieneAutoridadParaDecidir": "tiene_autoridad_para_decidir",
   "urgencia": "urgencia",
   "serviciosComplementarios": "servicios_complementarios",
   "motivoDeCalificacion": "motivo_de_calificacion"
  }
 },
 "actividadLeads": {
  "table": "actividad_leads",
  "cols": {
   "nota": "nota",
   "lead": "lead_ids",
   "tipo": "tipo",
   "autor": "autor",
   "fecha": "fecha"
  }
 },
 "clientes": {
  "table": "clientes",
  "cols": {
   "nombre": "nombre",
   "negocio": "negocio",
   "correo": "correo",
   "whatsApp": "whats_app",
   "ciudad": "ciudad",
   "estado": "estado",
   "origen": "origen",
   "valorDelCliente": "valor_del_cliente",
   "notas": "notas",
   "fechaDeRegistro": "fecha_de_registro",
   "leads": "leads_ids"
  }
 },
 "sesionesDeDiagnostico": {
  "table": "sesiones_de_diagnostico",
  "cols": {
   "id2": "id2",
   "tokenDeSesion": "token_de_sesion",
   "estado": "estado",
   "fechaDeExpiracion": "fecha_de_expiracion",
   "historialDeConversacion": "historial_de_conversacion",
   "respuestasDelUsuario": "respuestas_del_usuario",
   "calificada": "calificada",
   "criterioSectorElegible": "criterio_sector_elegible",
   "criterioProblemaComercial": "criterio_problema_comercial",
   "criterioDisposicionAInvertir": "criterio_presupuesto_usd200",
   "criterioAutoridadDeDecision": "criterio_autoridad_de_decision",
   "criterioUrgencia": "criterio_urgencia",
   "leadAsociado": "lead_asociado_id"
  }
 }
} as const;
