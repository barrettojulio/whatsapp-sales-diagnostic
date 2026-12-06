export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      actividad_leads: {
        Row: {
          autor: string | null
          fecha: string
          id: string
          lead_ids: string[]
          nota: string | null
          tipo: string | null
        }
        ComputedFields: never
        Insert: {
          autor?: string | null
          fecha?: string
          id?: string
          lead_ids?: string[]
          nota?: string | null
          tipo?: string | null
        }
        Update: {
          autor?: string | null
          fecha?: string
          id?: string
          lead_ids?: string[]
          nota?: string | null
          tipo?: string | null
        }
        Relationships: []
      }
      clientes: {
        Row: {
          ciudad: string | null
          correo: string | null
          estado: string | null
          fecha_de_registro: string
          id: string
          leads_ids: string[]
          negocio: string | null
          nombre: string | null
          notas: string | null
          origen: string | null
          valor_del_cliente: number | null
          whats_app: string | null
        }
        ComputedFields: never
        Insert: {
          ciudad?: string | null
          correo?: string | null
          estado?: string | null
          fecha_de_registro?: string
          id?: string
          leads_ids?: string[]
          negocio?: string | null
          nombre?: string | null
          notas?: string | null
          origen?: string | null
          valor_del_cliente?: number | null
          whats_app?: string | null
        }
        Update: {
          ciudad?: string | null
          correo?: string | null
          estado?: string | null
          fecha_de_registro?: string
          id?: string
          leads_ids?: string[]
          negocio?: string | null
          nombre?: string | null
          notas?: string | null
          origen?: string | null
          valor_del_cliente?: number | null
          whats_app?: string | null
        }
        Relationships: []
      }
      crm_allowed_emails: {
        Row: {
          email: string
        }
        ComputedFields: never
        Insert: {
          email: string
        }
        Update: {
          email?: string
        }
        Relationships: []
      }
      diagnosticos_whatsapp: {
        Row: {
          califica: boolean | null
          cita_agendada: string | null
          ciudad: string | null
          clickup_booking_details: Json | null
          clickup_sync_error: string | null
          clickup_sync_started_at: string | null
          clickup_task_id: string | null
          comentarios_adicionales: string | null
          como_muestra_productos: string | null
          conoce_su_costo_por_compra: string | null
          contactado: boolean | null
          conversacion_del_chat: string | null
          correo: string | null
          costo_por_compra_reportado: string | null
          crm_que_usa: string | null
          diagnostico_personalizado: string | null
          disposicion_a_invertir: string | null
          etapa_crm: string | null
          etapa_de_compra: number | null
          fecha: string
          gestion_de_conversaciones: string | null
          id: string
          inversion_en_publicidad: string | null
          inversion_en_publicidad_chat: string | null
          meta_muestra_compras_atribuidas: string | null
          motivo_de_calificacion: string | null
          nivel_recomendado: string | null
          niveles_actuales: string[] | null
          nombres_completos: string | null
          numero: number
          origen: string | null
          plataforma_de_tienda: string | null
          presupuesto_minimo_usd200: boolean | null
          problema_comercial_concreto: boolean | null
          proximo_seguimiento: string | null
          resumen_del_lead: string | null
          sector: string | null
          servicios_complementarios: string[] | null
          tiene_autoridad_para_decidir: boolean | null
          tipo_de_whats_app: string | null
          urgencia: boolean | null
          valor_estimado: number | null
          vende_por_whats_app: string | null
          whats_app: string | null
        }
        ComputedFields: never
        Insert: {
          califica?: boolean | null
          cita_agendada?: string | null
          ciudad?: string | null
          clickup_booking_details?: Json | null
          clickup_sync_error?: string | null
          clickup_sync_started_at?: string | null
          clickup_task_id?: string | null
          comentarios_adicionales?: string | null
          como_muestra_productos?: string | null
          conoce_su_costo_por_compra?: string | null
          contactado?: boolean | null
          conversacion_del_chat?: string | null
          correo?: string | null
          costo_por_compra_reportado?: string | null
          crm_que_usa?: string | null
          diagnostico_personalizado?: string | null
          disposicion_a_invertir?: string | null
          etapa_crm?: string | null
          etapa_de_compra?: number | null
          fecha?: string
          gestion_de_conversaciones?: string | null
          id?: string
          inversion_en_publicidad?: string | null
          inversion_en_publicidad_chat?: string | null
          meta_muestra_compras_atribuidas?: string | null
          motivo_de_calificacion?: string | null
          nivel_recomendado?: string | null
          niveles_actuales?: string[] | null
          nombres_completos?: string | null
          numero?: never
          origen?: string | null
          plataforma_de_tienda?: string | null
          presupuesto_minimo_usd200?: boolean | null
          problema_comercial_concreto?: boolean | null
          proximo_seguimiento?: string | null
          resumen_del_lead?: string | null
          sector?: string | null
          servicios_complementarios?: string[] | null
          tiene_autoridad_para_decidir?: boolean | null
          tipo_de_whats_app?: string | null
          urgencia?: boolean | null
          valor_estimado?: number | null
          vende_por_whats_app?: string | null
          whats_app?: string | null
        }
        Update: {
          califica?: boolean | null
          cita_agendada?: string | null
          ciudad?: string | null
          clickup_booking_details?: Json | null
          clickup_sync_error?: string | null
          clickup_sync_started_at?: string | null
          clickup_task_id?: string | null
          comentarios_adicionales?: string | null
          como_muestra_productos?: string | null
          conoce_su_costo_por_compra?: string | null
          contactado?: boolean | null
          conversacion_del_chat?: string | null
          correo?: string | null
          costo_por_compra_reportado?: string | null
          crm_que_usa?: string | null
          diagnostico_personalizado?: string | null
          disposicion_a_invertir?: string | null
          etapa_crm?: string | null
          etapa_de_compra?: number | null
          fecha?: string
          gestion_de_conversaciones?: string | null
          id?: string
          inversion_en_publicidad?: string | null
          inversion_en_publicidad_chat?: string | null
          meta_muestra_compras_atribuidas?: string | null
          motivo_de_calificacion?: string | null
          nivel_recomendado?: string | null
          niveles_actuales?: string[] | null
          nombres_completos?: string | null
          numero?: never
          origen?: string | null
          plataforma_de_tienda?: string | null
          presupuesto_minimo_usd200?: boolean | null
          problema_comercial_concreto?: boolean | null
          proximo_seguimiento?: string | null
          resumen_del_lead?: string | null
          sector?: string | null
          servicios_complementarios?: string[] | null
          tiene_autoridad_para_decidir?: boolean | null
          tipo_de_whats_app?: string | null
          urgencia?: boolean | null
          valor_estimado?: number | null
          vende_por_whats_app?: string | null
          whats_app?: string | null
        }
        Relationships: []
      }
      sesiones_de_diagnostico: {
        Row: {
          calificada: boolean | null
          criterio_autoridad_de_decision: boolean | null
          criterio_presupuesto_usd200: boolean | null
          criterio_problema_comercial: boolean | null
          criterio_sector_elegible: boolean | null
          criterio_urgencia: boolean | null
          estado: string | null
          fecha_de_expiracion: string | null
          historial_de_conversacion: string | null
          id: string
          id2: number
          lead_asociado_id: string | null
          respuestas_del_usuario: string | null
          token_de_sesion: string | null
        }
        ComputedFields: never
        Insert: {
          calificada?: boolean | null
          criterio_autoridad_de_decision?: boolean | null
          criterio_presupuesto_usd200?: boolean | null
          criterio_problema_comercial?: boolean | null
          criterio_sector_elegible?: boolean | null
          criterio_urgencia?: boolean | null
          estado?: string | null
          fecha_de_expiracion?: string | null
          historial_de_conversacion?: string | null
          id?: string
          id2?: never
          lead_asociado_id?: string | null
          respuestas_del_usuario?: string | null
          token_de_sesion?: string | null
        }
        Update: {
          calificada?: boolean | null
          criterio_autoridad_de_decision?: boolean | null
          criterio_presupuesto_usd200?: boolean | null
          criterio_problema_comercial?: boolean | null
          criterio_sector_elegible?: boolean | null
          criterio_urgencia?: boolean | null
          estado?: string | null
          fecha_de_expiracion?: string | null
          historial_de_conversacion?: string | null
          id?: string
          id2?: never
          lead_asociado_id?: string | null
          respuestas_del_usuario?: string | null
          token_de_sesion?: string | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "user"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "user"],
    },
  },
} as const
