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
    PostgrestVersion: "14.17"
  }
  public: {
    Tables: {
      accounts: {
        Row: {
          account_no: string
          approved: boolean
          client_address: string | null
          client_manager: string | null
          client_name: string | null
          created_at: string
          email: string | null
          id: string
          mobile: string | null
          notify_numbers: string | null
          phone: string | null
          reserved: boolean
          status: string
          updated_at: string
          user_id: string
          whatsapp: string | null
        }
        Insert: {
          account_no: string
          approved?: boolean
          client_address?: string | null
          client_manager?: string | null
          client_name?: string | null
          created_at?: string
          email?: string | null
          id?: string
          mobile?: string | null
          notify_numbers?: string | null
          phone?: string | null
          reserved?: boolean
          status?: string
          updated_at?: string
          user_id: string
          whatsapp?: string | null
        }
        Update: {
          account_no?: string
          approved?: boolean
          client_address?: string | null
          client_manager?: string | null
          client_name?: string | null
          created_at?: string
          email?: string | null
          id?: string
          mobile?: string | null
          notify_numbers?: string | null
          phone?: string | null
          reserved?: boolean
          status?: string
          updated_at?: string
          user_id?: string
          whatsapp?: string | null
        }
        Relationships: []
      }
      contracts: {
        Row: {
          account_no: string | null
          ad_duration: string | null
          ad_type: string | null
          ad_value: number | null
          broadcast_end: string | null
          broadcast_start: string | null
          bulletins_count: number | null
          client_address: string | null
          client_manager: string | null
          client_name: string | null
          client_no: string | null
          confirmed_at: string | null
          contract_date: string | null
          contract_no: string
          created_at: string
          daily_repeats: number | null
          days_count: number | null
          discount_percent: number | null
          id: string
          installments: Json
          paid_amount: number | null
          payment_method: string | null
          product_name: string | null
          product_type: string | null
          resolution: string | null
          screen: string | null
          screens_count: number | null
          seconds_count: number | null
          signed: boolean
          slot_no: number | null
          status: string
          unit_price: number | null
          updated_at: string
          user_id: string
          value_in_words: string | null
          value_seconds: number | null
        }
        Insert: {
          account_no?: string | null
          ad_duration?: string | null
          ad_type?: string | null
          ad_value?: number | null
          broadcast_end?: string | null
          broadcast_start?: string | null
          bulletins_count?: number | null
          client_address?: string | null
          client_manager?: string | null
          client_name?: string | null
          client_no?: string | null
          confirmed_at?: string | null
          contract_date?: string | null
          contract_no: string
          created_at?: string
          daily_repeats?: number | null
          days_count?: number | null
          discount_percent?: number | null
          id?: string
          installments?: Json
          paid_amount?: number | null
          payment_method?: string | null
          product_name?: string | null
          product_type?: string | null
          resolution?: string | null
          screen?: string | null
          screens_count?: number | null
          seconds_count?: number | null
          signed?: boolean
          slot_no?: number | null
          status?: string
          unit_price?: number | null
          updated_at?: string
          user_id: string
          value_in_words?: string | null
          value_seconds?: number | null
        }
        Update: {
          account_no?: string | null
          ad_duration?: string | null
          ad_type?: string | null
          ad_value?: number | null
          broadcast_end?: string | null
          broadcast_start?: string | null
          bulletins_count?: number | null
          client_address?: string | null
          client_manager?: string | null
          client_name?: string | null
          client_no?: string | null
          confirmed_at?: string | null
          contract_date?: string | null
          contract_no?: string
          created_at?: string
          daily_repeats?: number | null
          days_count?: number | null
          discount_percent?: number | null
          id?: string
          installments?: Json
          paid_amount?: number | null
          payment_method?: string | null
          product_name?: string | null
          product_type?: string | null
          resolution?: string | null
          screen?: string | null
          screens_count?: number | null
          seconds_count?: number | null
          signed?: boolean
          slot_no?: number | null
          status?: string
          unit_price?: number | null
          updated_at?: string
          user_id?: string
          value_in_words?: string | null
          value_seconds?: number | null
        }
        Relationships: []
      }
      ledger_entries: {
        Row: {
          account_no: string
          contract_id: string | null
          created_at: string
          credit: number
          debit: number
          description: string
          entry_date: string
          id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          account_no: string
          contract_id?: string | null
          created_at?: string
          credit?: number
          debit?: number
          description?: string
          entry_date?: string
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          account_no?: string
          contract_id?: string | null
          created_at?: string
          credit?: number
          debit?: number
          description?: string
          entry_date?: string
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ledger_entries_contract_id_fkey"
            columns: ["contract_id"]
            isOneToOne: false
            referencedRelation: "contracts"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          full_name: string | null
          id: string
        }
        Insert: {
          created_at?: string
          full_name?: string | null
          id: string
        }
        Update: {
          created_at?: string
          full_name?: string | null
          id?: string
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
