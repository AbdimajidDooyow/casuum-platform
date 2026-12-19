export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "activity": {
                  Row: {
                    "action": string,"actor_id": string | null,"created_at": string,"event_id": string,"id": number
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor_id"?: string | null,"created_at"?: string,"event_id": string,"id"?: never
                  }
                  Update: {
                    "action"?: string,"actor_id"?: string | null,"created_at"?: string,"event_id"?: string,"id"?: never
                  }
                  Relationships: [
                    {
      foreignKeyName: "activity_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    }
                  ]
                },"admissions": {
                  Row: {
                    "created_at": string,"event_id": string,"guest_id": string,"operator_id": string,"quantity": number,"reason": string | null,"request_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"event_id": string,"guest_id": string,"operator_id": string,"quantity": number,"reason"?: string | null,"request_id": string
                  }
                  Update: {
                    "created_at"?: string,"event_id"?: string,"guest_id"?: string,"operator_id"?: string,"quantity"?: number,"reason"?: string | null,"request_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "admissions_event_id_guest_id_fkey"
      columns: ["event_id","guest_id"]
isOneToOne: false
      referencedRelation: "guests"
      referencedColumns: ["event_id","id"]
    }
                  ]
                },"event_updates": {
                  Row: {
                    "event_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "event_id": string,"updated_at"?: string
                  }
                  Update: {
                    "event_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "event_updates_event_id_fkey"
      columns: ["event_id"]
isOneToOne: true
      referencedRelation: "events"
      referencedColumns: ["id"]
    }
                  ]
                },"events": {
                  Row: {
                    "bulk_import": boolean,"capacity": number,"created_at": string,"entitlement_limit": number,"id": string,"locale": string,"occasion": Database["public"]['Enums']["occasion"],"owner_id": string,"package_id": string,"package_name": string,"package_source": string,"reply_deadline": string | null,"seating": boolean,"starts_at": string,"state": Database["public"]['Enums']["event_state"],"timezone": string,"title": string,"venue": string
                  }
                  ComputedFields: never
                  Insert: {
                    "bulk_import"?: boolean,"capacity": number,"created_at"?: string,"entitlement_limit": number,"id"?: string,"locale": string,"occasion": Database["public"]['Enums']["occasion"],"owner_id": string,"package_id": string,"package_name": string,"package_source"?: string,"reply_deadline"?: string | null,"seating"?: boolean,"starts_at": string,"state"?: Database["public"]['Enums']["event_state"],"timezone"?: string,"title": string,"venue"?: string
                  }
                  Update: {
                    "bulk_import"?: boolean,"capacity"?: number,"created_at"?: string,"entitlement_limit"?: number,"id"?: string,"locale"?: string,"occasion"?: Database["public"]['Enums']["occasion"],"owner_id"?: string,"package_id"?: string,"package_name"?: string,"package_source"?: string,"reply_deadline"?: string | null,"seating"?: boolean,"starts_at"?: string,"state"?: Database["public"]['Enums']["event_state"],"timezone"?: string,"title"?: string,"venue"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "events_package_id_fkey"
      columns: ["package_id"]
isOneToOne: false
      referencedRelation: "packages"
      referencedColumns: ["id"]
    }
                  ]
                },"guests": {
                  Row: {
                    "admitted": number,"attending": number,"contact": string,"created_at": string,"event_id": string,"extra_decision": string | null,"extra_requested": number,"group_name": string,"id": string,"inviter_id": string | null,"name": string,"permitted": number,"replied_at": string | null,"reply": Database["public"]['Enums']["reply"],"revoked_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "admitted"?: number,"attending"?: number,"contact"?: string,"created_at"?: string,"event_id": string,"extra_decision"?: string | null,"extra_requested"?: number,"group_name"?: string,"id"?: string,"inviter_id"?: string | null,"name": string,"permitted": number,"replied_at"?: string | null,"reply"?: Database["public"]['Enums']["reply"],"revoked_at"?: string | null
                  }
                  Update: {
                    "admitted"?: number,"attending"?: number,"contact"?: string,"created_at"?: string,"event_id"?: string,"extra_decision"?: string | null,"extra_requested"?: number,"group_name"?: string,"id"?: string,"inviter_id"?: string | null,"name"?: string,"permitted"?: number,"replied_at"?: string | null,"reply"?: Database["public"]['Enums']["reply"],"revoked_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "guests_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "guests_event_id_inviter_id_fkey"
      columns: ["event_id","inviter_id"]
isOneToOne: false
      referencedRelation: "team_members"
      referencedColumns: ["event_id","user_id"]
    }
                  ]
                },"invitation_versions": {
                  Row: {
                    "created_at": string,"design": NonNullable<Json>,"event_id": string,"id": string,"published": boolean,"revision": number,"template_key": string,"template_version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"design": NonNullable<Json>,"event_id": string,"id"?: string,"published"?: boolean,"revision"?: number,"template_key": string,"template_version": number
                  }
                  Update: {
                    "created_at"?: string,"design"?: NonNullable<Json>,"event_id"?: string,"id"?: string,"published"?: boolean,"revision"?: number,"template_key"?: string,"template_version"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "invitation_versions_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    }
                  ]
                },"packages": {
                  Row: {
                    "active": boolean,"amount_minor": number,"bulk_import": boolean,"currency": string,"guest_limit": number,"id": string,"name": string,"revision": number,"seating": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"amount_minor": number,"bulk_import"?: boolean,"currency": string,"guest_limit": number,"id": string,"name": string,"revision"?: number,"seating"?: boolean
                  }
                  Update: {
                    "active"?: boolean,"amount_minor"?: number,"bulk_import"?: boolean,"currency"?: string,"guest_limit"?: number,"id"?: string,"name"?: string,"revision"?: number,"seating"?: boolean
                  }
                  Relationships: [
                    
                  ]
                },"payment_transactions": {
                  Row: {
                    "actor_id": string | null,"created_at": string,"id": number,"payment_id": string,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_id"?: string | null,"created_at"?: string,"id"?: never,"payment_id": string,"status": string
                  }
                  Update: {
                    "actor_id"?: string | null,"created_at"?: string,"id"?: never,"payment_id"?: string,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "payment_transactions_payment_id_fkey"
      columns: ["payment_id"]
isOneToOne: false
      referencedRelation: "payments"
      referencedColumns: ["id"]
    }
                  ]
                },"payments": {
                  Row: {
                    "amount_minor": number,"bulk_import": boolean,"created_at": string,"currency": string,"event_id": string,"guest_limit": number,"id": string,"package_id": string,"package_name": string,"package_revision": number,"provider": string,"reference": string,"request_id": string,"reviewed_at": string | null,"reviewed_by": string | null,"seating": boolean,"status": string,"submitted_by": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_minor": number,"bulk_import"?: boolean,"created_at"?: string,"currency": string,"event_id": string,"guest_limit": number,"id"?: string,"package_id": string,"package_name": string,"package_revision"?: number,"provider"?: string,"reference": string,"request_id"?: string,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"seating"?: boolean,"status"?: string,"submitted_by": string
                  }
                  Update: {
                    "amount_minor"?: number,"bulk_import"?: boolean,"created_at"?: string,"currency"?: string,"event_id"?: string,"guest_limit"?: number,"id"?: string,"package_id"?: string,"package_name"?: string,"package_revision"?: number,"provider"?: string,"reference"?: string,"request_id"?: string,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"seating"?: boolean,"status"?: string,"submitted_by"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "payments_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_package_id_fkey"
      columns: ["package_id"]
isOneToOne: false
      referencedRelation: "packages"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "display_name": string,"id": string,"locale": string
                  }
                  ComputedFields: never
                  Insert: {
                    "display_name"?: string,"id": string,"locale"?: string
                  }
                  Update: {
                    "display_name"?: string,"id"?: string,"locale"?: string
                  }
                  Relationships: [
                    
                  ]
                },"seat_assignments": {
                  Row: {
                    "event_id": string,"guest_id": string,"table_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "event_id": string,"guest_id": string,"table_id": string
                  }
                  Update: {
                    "event_id"?: string,"guest_id"?: string,"table_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "seat_assignments_event_id_guest_id_fkey"
      columns: ["event_id","guest_id"]
isOneToOne: false
      referencedRelation: "guests"
      referencedColumns: ["event_id","id"]
    },{
      foreignKeyName: "seat_assignments_event_id_table_id_fkey"
      columns: ["event_id","table_id"]
isOneToOne: false
      referencedRelation: "seating_tables"
      referencedColumns: ["event_id","id"]
    }
                  ]
                },"seating_tables": {
                  Row: {
                    "event_id": string,"id": string,"name": string,"seats": number,"section": string
                  }
                  ComputedFields: never
                  Insert: {
                    "event_id": string,"id"?: string,"name": string,"seats": number,"section"?: string
                  }
                  Update: {
                    "event_id"?: string,"id"?: string,"name"?: string,"seats"?: number,"section"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "seating_tables_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    }
                  ]
                },"support_requests": {
                  Row: {
                    "answered_at": string | null,"answered_by": string | null,"created_at": string,"id": string,"message": string,"response": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "answered_at"?: string | null,"answered_by"?: string | null,"created_at"?: string,"id"?: string,"message": string,"response"?: string | null,"user_id": string
                  }
                  Update: {
                    "answered_at"?: string | null,"answered_by"?: string | null,"created_at"?: string,"id"?: string,"message"?: string,"response"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"team_members": {
                  Row: {
                    "active": boolean,"allowance": number,"event_id": string,"role": Database["public"]['Enums']["team_role"],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"allowance"?: number,"event_id": string,"role": Database["public"]['Enums']["team_role"],"user_id": string
                  }
                  Update: {
                    "active"?: boolean,"allowance"?: number,"event_id"?: string,"role"?: Database["public"]['Enums']["team_role"],"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "team_members_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    }
                  ]
                },"template_availability": {
                  Row: {
                    "enabled": boolean,"template_key": string
                  }
                  ComputedFields: never
                  Insert: {
                    "enabled": boolean,"template_key": string
                  }
                  Update: {
                    "enabled"?: boolean,"template_key"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "add_guest":
{ Args: { "contact_detail"?: string,"e": string,"group_label"?: string,"guest_name": string,"seats": number }; Returns: string
                           },
"add_seating_table":
{ Args: { "e": string,"seat_count": number,"table_name": string }; Returns: string
                           },
"admin_account_status":
{ Args: { "subject_id": string,"suspend": boolean }; Returns: undefined
                           },
"admin_archive_event":
{ Args: { "e": string }; Returns: undefined
                           },
"admin_events":
{ Args: { "page_start": number,"term": string }; Returns: {
              "capacity": number,"guest_limit": number,"host": string,"id": string,"package_name": string,"starts_at": string,"state": Database["public"]['Enums']["event_state"],"title": string,"zone": string
            }[]
                           },
"admin_history_page":
{ Args: { "page_start": number }; Returns: {
              "action": string,"actor": string,"actor_id": string,"at_time": string,"record_id": number,"subject": string
            }[]
                           },
"admin_people":
{ Args: { "page_start": number,"term": string }; Returns: {
              "email": string,"id": string,"joined": string,"name": string,"protected": boolean,"suspended": boolean
            }[]
                           },
"admin_queue":
{ Args: Record<PropertyKey, never>; Returns: {
              "receipts": number,"requests": number
            }[]
                           },
"admin_restore_event":
{ Args: { "e": string }; Returns: undefined
                           },
"admin_support":
{ Args: { "open_only": boolean,"page_start": number }; Returns: {
              "created_at": string,"email": string,"id": string,"message": string,"requester": string,"response": string
            }[]
                           },
"answer_help":
{ Args: { "answer": string,"ticket": string }; Returns: undefined
                           },
"assign_table":
{ Args: { "e": string,"g": string,"t"?: string }; Returns: undefined
                           },
"attendance_breakdown":
{ Args: { "e": string }; Returns: Json
                           },
"change_allowance":
{ Args: { "e": string,"enabled"?: boolean,"member": string,"seats": number }; Returns: undefined
                           },
"change_event_state":
{ Args: { "e": string,"new_state": Database["public"]['Enums']["event_state"] }; Returns: undefined
                           },
"check_api_account":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"configure_package":
{ Args: { "enabled": boolean,"expected_revision": number,"include_import": boolean,"include_seating": boolean,"iso_currency": string,"label": string,"limit_count": number,"package_key": string,"price_minor": number }; Returns: undefined
                           },
"correct_admission":
{ Args: { "e": string,"explanation": string,"g": string,"operation": string,"seats": number }; Returns: undefined
                           },
"create_event":
{ Args: { "event_title": string,"guest_limit": number,"kind": Database["public"]['Enums']["occasion"],"language_code"?: string,"location"?: string,"starts": string,"zone"?: string }; Returns: string
                           },
"create_team_invite":
{ Args: { "address": string,"e": string,"role_key": Database["public"]['Enums']["team_role"],"seats": number }; Returns: string
                           },
"decide_extra":
{ Args: { "approve": boolean,"e": string,"g": string }; Returns: undefined
                           },
"edit_guest":
{ Args: { "contact_detail": string,"e": string,"g": string,"group_label": string,"guest_name": string,"seats": number }; Returns: undefined
                           },
"event_attention":
{ Args: { "e": string }; Returns: {
              "extra_requests": number,"unseated_groups": number
            }[]
                           },
"event_report":
{ Args: { "e": string }; Returns: Json
                           },
"event_report_snapshot":
{ Args: { "e": string }; Returns: Json
                           },
"event_role":
{ Args: { "e": string }; Returns: string
                           },
"gallery_photo":
{ Args: { "slot": number,"token": string }; Returns: string
                           },
"gate_lookup":
{ Args: { "e": string,"query_text": string }; Returns: {
              "already_in": number,"expected": number,"guest_id": string,"guest_name": string,"permitted_count": number
            }[]
                           },
"gate_pass":
{ Args: { "e": string,"pass": string }; Returns: {
              "already_in": number,"expected": number,"guest_id": string,"guest_name": string,"permitted_count": number
            }[]
                           },
"gate_receipt":
{ Args: { "e": string,"operation": string }; Returns: number
                           },
"gate_totals":
{ Args: { "e": string }; Returns: {
              "remaining": number,"welcomed": number
            }[]
                           },
"guest_list":
{ Args: { "e": string,"page_start"?: number,"recent_first"?: boolean,"removed"?: boolean,"reply_filter"?: Database["public"]['Enums']["reply"],"search_term"?: string }; Returns: {
              "admitted": number,"attending": number,"contact": string,"extra_requested": number,"group_name": string,"id": string,"invitation_status": string,"name": string,"permitted": number,"reply": Database["public"]['Enums']["reply"]
            }[]
                           },
"guest_reply_summary":
{ Args: { "e": string }; Returns: {
              "awaiting": number,"coming": number,"declined": number,"requests": number
            }[]
                           },
"import_guests":
{ Args: { "e": string,"entries": Json }; Returns: number
                           },
"invitation_photo":
{ Args: { "token": string }; Returns: string
                           },
"issue_invitation":
{ Args: { "e": string,"g": string }; Returns: string
                           },
"join_team":
{ Args: { "token": string }; Returns: string
                           },
"my_events":
{ Args: { "page_start"?: number }; Returns: {
              "id": string,"occasion": Database["public"]['Enums']["occasion"],"starts_at": string,"state": Database["public"]['Enums']["event_state"],"timezone": string,"title": string
            }[]
                           },
"platform_access":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"read_invitation":
{ Args: { "token": string }; Returns: Json
                           },
"record_invitation_open":
{ Args: { "token": string }; Returns: boolean
                           },
"remove_seating_table":
{ Args: { "e": string,"table_id": string }; Returns: undefined
                           },
"request_help":
{ Args: { "body": string }; Returns: undefined
                           },
"reserve_photo_upload":
{ Args: { "e": string }; Returns: boolean
                           },
"respond":
{ Args: { "attending_count": number,"extra"?: number,"token": string }; Returns: undefined
                           },
"review_extra_request":
{ Args: { "approve": boolean,"e": string,"expected_count": number,"g": string }; Returns: undefined
                           },
"review_payment":
{ Args: { "approve": boolean,"payment": string }; Returns: undefined
                           },
"revoke_guest":
{ Args: { "e": string,"g": string }; Returns: undefined
                           },
"revoke_invitation_link":
{ Args: { "e": string,"g": string }; Returns: undefined
                           },
"save_edition":
{ Args: { "e": string,"publish": boolean,"settings": Json,"template": string,"version": number }; Returns: string
                           },
"save_seating_table":
{ Args: { "e": string,"group_label"?: string,"seat_count": number,"table_id"?: string,"table_name": string }; Returns: string
                           },
"save_studio":
{ Args: { "e": string,"expected": number,"publish": boolean,"settings": Json,"template": string }; Returns: number
                           },
"seating_list":
{ Args: { "e": string,"page_start"?: number,"term"?: string }; Returns: {
              "guest_id": string,"guest_name": string,"places": number,"table_id": string,"table_name": string
            }[]
                           },
"set_reply_deadline":
{ Args: { "deadline"?: string,"e": string }; Returns: undefined
                           },
"set_template_available":
{ Args: { "enabled_value": boolean,"template": string }; Returns: undefined
                           },
"simulate_payment":
{ Args: { "buyer": string,"e": string,"outcome": string,"package_key": string,"quote": number,"request_key": string }; Returns: string
                           },
"submit_payment":
{ Args: { "e": string,"package_key": string,"quote"?: number,"receipt": string }; Returns: string
                           },
"table_overview":
{ Args: { "e": string,"term"?: string }; Returns: {
              "assigned": number,"id": string,"name": string,"seats": number,"section": string
            }[]
                           },
"team_roster":
{ Args: { "e": string }; Returns: {
              "active": boolean,"allowance": number,"member": string,"name": string,"role": Database["public"]['Enums']["team_role"],"used": number
            }[]
                           },
"transfer_allowance":
{ Args: { "e": string,"seats": number,"source_member": string,"target_member": string }; Returns: undefined
                           },
"update_event":
{ Args: { "deadline": string,"e": string,"event_title": string,"guest_limit": number,"kind": Database["public"]['Enums']["occasion"],"language_code": string,"location": string,"starts": string,"zone": string }; Returns: undefined
                           },
"welcome_guest":
{ Args: { "e": string,"g": string,"operation": string,"pass": string,"seats": number }; Returns: number
                           },
"withdraw_receipt":
{ Args: { "e": string,"payment": string }; Returns: undefined
                           }
          }
          Enums: {
            "event_state": "draft"|"published"|"completed"|"canceled"|"archived","occasion": "wedding"|"engagement"|"birthday"|"graduation"|"dinner"|"corporate"|"conference"|"other","reply": "pending"|"accepted"|"declined","team_role": "co_organizer"|"inviter"|"gate"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            "event_state": ["draft", "published", "completed", "canceled", "archived"],"occasion": ["wedding", "engagement", "birthday", "graduation", "dinner", "corporate", "conference", "other"],"reply": ["pending", "accepted", "declined"],"team_role": ["co_organizer", "inviter", "gate"]
          }
        }
} as const
