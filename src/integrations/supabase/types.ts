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
    PostgrestVersion: "13.0.4"
  }
  public: {
    Tables: {
      call_analysis: {
        Row: {
          analysis_id: string
          call_id: string
          extracted_entities: Json | null
          sentiment_label: string | null
          sentiment_score: number | null
          summary: string | null
        }
        Insert: {
          analysis_id?: string
          call_id: string
          extracted_entities?: Json | null
          sentiment_label?: string | null
          sentiment_score?: number | null
          summary?: string | null
        }
        Update: {
          analysis_id?: string
          call_id?: string
          extracted_entities?: Json | null
          sentiment_label?: string | null
          sentiment_score?: number | null
          summary?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_call_analysis"
            columns: ["call_id"]
            isOneToOne: true
            referencedRelation: "calls"
            referencedColumns: ["call_id"]
          },
        ]
      }
      calls: {
        Row: {
          call_id: string
          call_outcome: string | null
          call_source: string
          client_id: string
          duration_seconds: number | null
          end_time: string | null
          start_time: string
        }
        Insert: {
          call_id?: string
          call_outcome?: string | null
          call_source: string
          client_id: string
          duration_seconds?: number | null
          end_time?: string | null
          start_time?: string
        }
        Update: {
          call_id?: string
          call_outcome?: string | null
          call_source?: string
          client_id?: string
          duration_seconds?: number | null
          end_time?: string | null
          start_time?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_client"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["client_id"]
          },
        ]
      }
      clients: {
        Row: {
          client_id: string
          email: string | null
          first_seen: string
          full_name: string | null
          last_seen: string
          phone_number: string
        }
        Insert: {
          client_id?: string
          email?: string | null
          first_seen?: string
          full_name?: string | null
          last_seen?: string
          phone_number: string
        }
        Update: {
          client_id?: string
          email?: string | null
          first_seen?: string
          full_name?: string | null
          last_seen?: string
          phone_number?: string
        }
        Relationships: []
      }
      document_metadata: {
        Row: {
          created_at: string | null
          id: string
          schema: string | null
          title: string | null
          url: string | null
        }
        Insert: {
          created_at?: string | null
          id: string
          schema?: string | null
          title?: string | null
          url?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          schema?: string | null
          title?: string | null
          url?: string | null
        }
        Relationships: []
      }
      document_rows: {
        Row: {
          dataset_id: string | null
          id: number
          row_data: Json | null
        }
        Insert: {
          dataset_id?: string | null
          id?: number
          row_data?: Json | null
        }
        Update: {
          dataset_id?: string | null
          id?: number
          row_data?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "document_rows_dataset_id_fkey"
            columns: ["dataset_id"]
            isOneToOne: false
            referencedRelation: "document_metadata"
            referencedColumns: ["id"]
          },
        ]
      }
      documents: {
        Row: {
          content: string | null
          embedding: string | null
          id: number
          metadata: Json | null
        }
        Insert: {
          content?: string | null
          embedding?: string | null
          id?: number
          metadata?: Json | null
        }
        Update: {
          content?: string | null
          embedding?: string | null
          id?: number
          metadata?: Json | null
        }
        Relationships: []
      }
      memories: {
        Row: {
          content: string | null
          embedding: string | null
          id: number
          metadata: Json | null
        }
        Insert: {
          content?: string | null
          embedding?: string | null
          id?: number
          metadata?: Json | null
        }
        Update: {
          content?: string | null
          embedding?: string | null
          id?: number
          metadata?: Json | null
        }
        Relationships: []
      }
      n8n_chat_histories: {
        Row: {
          id: number
          message: Json
          session_id: string
        }
        Insert: {
          id?: number
          message: Json
          session_id: string
        }
        Update: {
          id?: number
          message?: Json
          session_id?: string
        }
        Relationships: []
      }
      transcripts: {
        Row: {
          call_id: string
          full_transcript: string
          transcript_id: string
        }
        Insert: {
          call_id: string
          full_transcript: string
          transcript_id?: string
        }
        Update: {
          call_id?: string
          full_transcript?: string
          transcript_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_call_transcript"
            columns: ["call_id"]
            isOneToOne: true
            referencedRelation: "calls"
            referencedColumns: ["call_id"]
          },
        ]
      }
      vapi_api_keys: {
        Row: {
          api_key: string
          created_at: string
          id: string
          organization_id: string | null
          organization_name: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          api_key: string
          created_at?: string
          id?: string
          organization_id?: string | null
          organization_name?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          api_key?: string
          created_at?: string
          id?: string
          organization_id?: string | null
          organization_name?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      vapi_assistants: {
        Row: {
          created_at: string
          end_call_message: string | null
          first_message: string | null
          first_message_mode: string | null
          id: string
          is_server_url_secret_set: boolean | null
          max_duration_seconds: number | null
          model: Json
          name: string
          org_id: string
          silence_timeout_seconds: number | null
          transcriber: Json
          updated_at: string
          voice: Json
          voicemail_message: string | null
        }
        Insert: {
          created_at?: string
          end_call_message?: string | null
          first_message?: string | null
          first_message_mode?: string | null
          id: string
          is_server_url_secret_set?: boolean | null
          max_duration_seconds?: number | null
          model: Json
          name: string
          org_id: string
          silence_timeout_seconds?: number | null
          transcriber: Json
          updated_at?: string
          voice: Json
          voicemail_message?: string | null
        }
        Update: {
          created_at?: string
          end_call_message?: string | null
          first_message?: string | null
          first_message_mode?: string | null
          id?: string
          is_server_url_secret_set?: boolean | null
          max_duration_seconds?: number | null
          model?: Json
          name?: string
          org_id?: string
          silence_timeout_seconds?: number | null
          transcriber?: Json
          updated_at?: string
          voice?: Json
          voicemail_message?: string | null
        }
        Relationships: []
      }
      vapi_calls: {
        Row: {
          analysis: Json | null
          artifact: Json | null
          assistant_id: string | null
          audio: Json | null
          campaign_id: string | null
          cost: number | null
          cost_breakdown: Json | null
          costs: Json | null
          created_at: string
          customer: Json | null
          ended_at: string | null
          ended_reason: string | null
          id: string
          messages: Json | null
          org_id: string
          phone_call_provider: string | null
          phone_call_provider_id: string | null
          phone_number_id: string | null
          recording_url: string | null
          squad_id: string | null
          started_at: string | null
          status: string
          stereo_recording_url: string | null
          summary: string | null
          transcript: string | null
          type: string
          updated_at: string
          video: Json | null
        }
        Insert: {
          analysis?: Json | null
          artifact?: Json | null
          assistant_id?: string | null
          audio?: Json | null
          campaign_id?: string | null
          cost?: number | null
          cost_breakdown?: Json | null
          costs?: Json | null
          created_at?: string
          customer?: Json | null
          ended_at?: string | null
          ended_reason?: string | null
          id: string
          messages?: Json | null
          org_id: string
          phone_call_provider?: string | null
          phone_call_provider_id?: string | null
          phone_number_id?: string | null
          recording_url?: string | null
          squad_id?: string | null
          started_at?: string | null
          status: string
          stereo_recording_url?: string | null
          summary?: string | null
          transcript?: string | null
          type: string
          updated_at?: string
          video?: Json | null
        }
        Update: {
          analysis?: Json | null
          artifact?: Json | null
          assistant_id?: string | null
          audio?: Json | null
          campaign_id?: string | null
          cost?: number | null
          cost_breakdown?: Json | null
          costs?: Json | null
          created_at?: string
          customer?: Json | null
          ended_at?: string | null
          ended_reason?: string | null
          id?: string
          messages?: Json | null
          org_id?: string
          phone_call_provider?: string | null
          phone_call_provider_id?: string | null
          phone_number_id?: string | null
          recording_url?: string | null
          squad_id?: string | null
          started_at?: string | null
          status?: string
          stereo_recording_url?: string | null
          summary?: string | null
          transcript?: string | null
          type?: string
          updated_at?: string
          video?: Json | null
        }
        Relationships: []
      }
      vapi_campaigns: {
        Row: {
          assistant_id: string | null
          called_contacts: number | null
          created_at: string
          csv_file_id: string | null
          ended_at: string | null
          failed_calls: number | null
          id: string
          name: string
          org_id: string
          phone_number_id: string | null
          scheduled_at: string | null
          settings: Json | null
          started_at: string | null
          status: string
          successful_calls: number | null
          total_contacts: number | null
          total_cost: number | null
          type: string
          updated_at: string
        }
        Insert: {
          assistant_id?: string | null
          called_contacts?: number | null
          created_at?: string
          csv_file_id?: string | null
          ended_at?: string | null
          failed_calls?: number | null
          id: string
          name: string
          org_id: string
          phone_number_id?: string | null
          scheduled_at?: string | null
          settings?: Json | null
          started_at?: string | null
          status: string
          successful_calls?: number | null
          total_contacts?: number | null
          total_cost?: number | null
          type: string
          updated_at?: string
        }
        Update: {
          assistant_id?: string | null
          called_contacts?: number | null
          created_at?: string
          csv_file_id?: string | null
          ended_at?: string | null
          failed_calls?: number | null
          id?: string
          name?: string
          org_id?: string
          phone_number_id?: string | null
          scheduled_at?: string | null
          settings?: Json | null
          started_at?: string | null
          status?: string
          successful_calls?: number | null
          total_contacts?: number | null
          total_cost?: number | null
          type?: string
          updated_at?: string
        }
        Relationships: []
      }
      vapi_chat_logs: {
        Row: {
          created_at: string
          id: string
          messages: Json
          status: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id: string
          messages: Json
          status: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          messages?: Json
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      vapi_phone_numbers: {
        Row: {
          cost: number | null
          created_at: string
          enabled: boolean | null
          id: string
          inbound_enabled: boolean | null
          metadata: Json | null
          name: string | null
          number: string
          org_id: string
          outbound_enabled: boolean | null
          provider: string
          provider_account_id: string | null
          provider_application_id: string | null
          updated_at: string
          voicemail_enabled: boolean | null
        }
        Insert: {
          cost?: number | null
          created_at?: string
          enabled?: boolean | null
          id: string
          inbound_enabled?: boolean | null
          metadata?: Json | null
          name?: string | null
          number: string
          org_id: string
          outbound_enabled?: boolean | null
          provider: string
          provider_account_id?: string | null
          provider_application_id?: string | null
          updated_at?: string
          voicemail_enabled?: boolean | null
        }
        Update: {
          cost?: number | null
          created_at?: string
          enabled?: boolean | null
          id?: string
          inbound_enabled?: boolean | null
          metadata?: Json | null
          name?: string | null
          number?: string
          org_id?: string
          outbound_enabled?: boolean | null
          provider?: string
          provider_account_id?: string | null
          provider_application_id?: string | null
          updated_at?: string
          voicemail_enabled?: boolean | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      match_documents: {
        Args: { filter?: Json; match_count?: number; query_embedding: string }
        Returns: {
          content: string
          id: number
          metadata: Json
          similarity: number
        }[]
      }
      match_memories: {
        Args: { filter?: Json; match_count?: number; query_embedding: string }
        Returns: {
          content: string
          id: number
          metadata: Json
          similarity: number
        }[]
      }
    }
    Enums: {
      [_ in never]: never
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
