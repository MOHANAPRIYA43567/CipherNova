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
    PostgrestVersion: "14.4"
  }
  public: {
    Tables: {
      drafts: {
        Row: {
          created_at: string
          encrypted_body: string | null
          id: string
          integrity_hash: string | null
          recipient_id: string | null
          subject: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          encrypted_body?: string | null
          id?: string
          integrity_hash?: string | null
          recipient_id?: string | null
          subject?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          encrypted_body?: string | null
          id?: string
          integrity_hash?: string | null
          recipient_id?: string | null
          subject?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      email_attachments: {
        Row: {
          created_at: string
          email_id: string | null
          encryption_algorithm: string
          file_name: string
          file_size: number
          file_type: string
          id: string
          integrity_hash: string
          is_verified: boolean | null
          sender_id: string
          storage_path: string
        }
        Insert: {
          created_at?: string
          email_id?: string | null
          encryption_algorithm?: string
          file_name: string
          file_size: number
          file_type: string
          id?: string
          integrity_hash: string
          is_verified?: boolean | null
          sender_id: string
          storage_path: string
        }
        Update: {
          created_at?: string
          email_id?: string | null
          encryption_algorithm?: string
          file_name?: string
          file_size?: number
          file_type?: string
          id?: string
          integrity_hash?: string
          is_verified?: boolean | null
          sender_id?: string
          storage_path?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_attachments_email_id_fkey"
            columns: ["email_id"]
            isOneToOne: false
            referencedRelation: "emails"
            referencedColumns: ["id"]
          },
        ]
      }
      emails: {
        Row: {
          created_at: string
          encrypted_body: string
          encryption_algorithm: string
          expires_at: string | null
          id: string
          integrity_hash: string
          is_read: boolean
          receiver_email: string
          receiver_id: string
          sender_email: string
          sender_id: string
          signature: string
          signature_algorithm: string
          subject: string
        }
        Insert: {
          created_at?: string
          encrypted_body: string
          encryption_algorithm?: string
          expires_at?: string | null
          id?: string
          integrity_hash: string
          is_read?: boolean
          receiver_email: string
          receiver_id: string
          sender_email: string
          sender_id: string
          signature: string
          signature_algorithm?: string
          subject: string
        }
        Update: {
          created_at?: string
          encrypted_body?: string
          encryption_algorithm?: string
          expires_at?: string | null
          id?: string
          integrity_hash?: string
          is_read?: boolean
          receiver_email?: string
          receiver_id?: string
          sender_email?: string
          sender_id?: string
          signature?: string
          signature_algorithm?: string
          subject?: string
        }
        Relationships: []
      }
      isolation_scans: {
        Row: {
          created_at: string
          id: string
          logs: Json | null
          phase: string
          target_name: string
          target_origin: string | null
          target_size: string | null
          target_type: string
          user_id: string
          verdict: string
        }
        Insert: {
          created_at?: string
          id?: string
          logs?: Json | null
          phase?: string
          target_name: string
          target_origin?: string | null
          target_size?: string | null
          target_type?: string
          user_id: string
          verdict?: string
        }
        Update: {
          created_at?: string
          id?: string
          logs?: Json | null
          phase?: string
          target_name?: string
          target_origin?: string | null
          target_size?: string | null
          target_type?: string
          user_id?: string
          verdict?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          dilithium_private_key: string | null
          dilithium_public_key: string | null
          display_name: string | null
          email: string | null
          id: string
          keys_created_at: string | null
          kyber_private_key: string | null
          kyber_public_key: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          dilithium_private_key?: string | null
          dilithium_public_key?: string | null
          display_name?: string | null
          email?: string | null
          id?: string
          keys_created_at?: string | null
          kyber_private_key?: string | null
          kyber_public_key?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          dilithium_private_key?: string | null
          dilithium_public_key?: string | null
          display_name?: string | null
          email?: string | null
          id?: string
          keys_created_at?: string | null
          kyber_private_key?: string | null
          kyber_public_key?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      security_events: {
        Row: {
          created_at: string
          description: string
          event_type: string
          id: string
          metadata: Json | null
          severity: string
          user_id: string
        }
        Insert: {
          created_at?: string
          description: string
          event_type: string
          id?: string
          metadata?: Json | null
          severity?: string
          user_id: string
        }
        Update: {
          created_at?: string
          description?: string
          event_type?: string
          id?: string
          metadata?: Json | null
          severity?: string
          user_id?: string
        }
        Relationships: []
      }
      trust_network: {
        Row: {
          contact_id: string
          created_at: string
          id: string
          interaction_count: number
          last_interaction_at: string | null
          manually_verified: boolean
          trust_level: string
          updated_at: string
          user_id: string
          verified_key: boolean
        }
        Insert: {
          contact_id: string
          created_at?: string
          id?: string
          interaction_count?: number
          last_interaction_at?: string | null
          manually_verified?: boolean
          trust_level?: string
          updated_at?: string
          user_id: string
          verified_key?: boolean
        }
        Update: {
          contact_id?: string
          created_at?: string
          id?: string
          interaction_count?: number
          last_interaction_at?: string | null
          manually_verified?: boolean
          trust_level?: string
          updated_at?: string
          user_id?: string
          verified_key?: boolean
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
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
