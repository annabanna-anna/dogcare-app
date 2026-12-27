import type { CareScheduleEntry, DayPart, DogGroupMember, DogSize, OutingRule, TaskStatus, TaskType, YesNoUnsure } from '../types'

// Hand-written types matching supabase/schema.sql.
// If the schema changes, regenerate with:
//   npx supabase gen types typescript --project-id <ref> > src/lib/database.types.ts
// (and reconcile with the hand-tuned bits below, e.g. care_schedule's JSON shape).

export interface Database {
  public: {
    Tables: {
      dogs: {
        Relationships: []
        Row: {
          id: string
          owner_id: string
          name: string
          breed: string
          size: DogSize
          additional_dogs: DogGroupMember[]
          owner_name: string
          owner_contact: string
          photo_url: string | null
          behavior_notes: string
          food_notes: string
          medication_notes: string
          walk_notes: string
          emergency_notes: string
          other_notes: string
          has_allergies: YesNoUnsure
          allergy_notes: string
          goes_to_dog_parks: YesNoUnsure
          dog_park_notes: string
          walk_time_flexible: boolean
          care_schedule: CareScheduleEntry[]
          outing_rule: OutingRule | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          owner_id: string
          name: string
          breed?: string
          size?: DogSize
          additional_dogs?: DogGroupMember[]
          owner_name?: string
          owner_contact?: string
          photo_url?: string | null
          behavior_notes?: string
          food_notes?: string
          medication_notes?: string
          walk_notes?: string
          emergency_notes?: string
          other_notes?: string
          has_allergies?: YesNoUnsure
          allergy_notes?: string
          goes_to_dog_parks?: YesNoUnsure
          dog_park_notes?: string
          walk_time_flexible?: boolean
          care_schedule?: CareScheduleEntry[]
          outing_rule?: OutingRule | null
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database['public']['Tables']['dogs']['Insert']>
      }
      stays: {
        Relationships: []
        Row: {
          id: string
          owner_id: string
          dog_id: string
          start_date: string
          end_date: string
          notes: string | null
          dog_keys: string[] | null
          last_out_at: string | null
          created_at: string
        }
        Insert: {
          id?: string
          owner_id: string
          dog_id: string
          start_date: string
          end_date: string
          notes?: string | null
          dog_keys?: string[] | null
          last_out_at?: string | null
          created_at?: string
        }
        Update: Partial<Database['public']['Tables']['stays']['Insert']>
      }
      tasks: {
        Relationships: []
        Row: {
          id: string
          owner_id: string
          stay_id: string
          dog_id: string
          dog_name: string
          type: TaskType
          title: string
          scheduled_time: string
          note: string | null
          status: TaskStatus
          completed_at: string | null
          day_part: DayPart | null
          logged: boolean
          original_time: string | null
          remind_at: string | null
          google_ext_id: string | null
          google_ext_kind: string | null
          reminder_sent_at: string | null
        }
        Insert: {
          id?: string
          owner_id: string
          stay_id: string
          dog_id: string
          dog_name: string
          type: TaskType
          title: string
          scheduled_time: string
          note?: string | null
          status?: TaskStatus
          completed_at?: string | null
          day_part?: DayPart | null
          logged?: boolean
          original_time?: string | null
          remind_at?: string | null
          google_ext_id?: string | null
          google_ext_kind?: string | null
          reminder_sent_at?: string | null
        }
        Update: Partial<Database['public']['Tables']['tasks']['Insert']>
      }
      planned_reminders: {
        Relationships: []
        Row: {
          id: string
          owner_id: string
          stay_id: string
          dog_name: string
          title: string
          type: TaskType
          remind_for: string
          sent_at: string | null
        }
        Insert: {
          id?: string
          owner_id: string
          stay_id: string
          dog_name: string
          title: string
          type: TaskType
          remind_for: string
          sent_at?: string | null
        }
        Update: Partial<Database['public']['Tables']['planned_reminders']['Insert']>
      }
      push_subscriptions: {
        Relationships: []
        Row: {
          id: string
          owner_id: string
          endpoint: string
          p256dh: string
          auth: string
          reminder_minutes: number
          created_at: string
        }
        Insert: {
          id?: string
          owner_id: string
          endpoint: string
          p256dh: string
          auth: string
          reminder_minutes?: number
          created_at?: string
        }
        Update: Partial<Database['public']['Tables']['push_subscriptions']['Insert']>
      }
      feedback_reports: {
        Relationships: []
        Row: {
          id: string
          owner_id: string
          type: 'bug' | 'contact'
          message: string
          contact_email: string | null
          page_context: string | null
          created_at: string
        }
        Insert: {
          id?: string
          owner_id: string
          type: 'bug' | 'contact'
          message: string
          contact_email?: string | null
          page_context?: string | null
          created_at?: string
        }
        Update: Partial<Database['public']['Tables']['feedback_reports']['Insert']>
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: Record<string, never>
  }
}
