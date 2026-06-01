export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          full_name: string | null
          avatar_url: string | null
          bio: string | null
          website: string | null
          plan: string
          department: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          full_name?: string | null
          avatar_url?: string | null
          bio?: string | null
          website?: string | null
          plan?: string
          department?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          full_name?: string | null
          avatar_url?: string | null
          bio?: string | null
          website?: string | null
          plan?: string
          department?: string | null
          updated_at?: string
        }
      }
      newsletter_subscribers: {
        Row: {
          id: string
          email: string
          subscribed_at: string | null
          is_active: boolean | null
        }
        Insert: {
          id?: string
          email: string
          subscribed_at?: string | null
          is_active?: boolean | null
        }
        Update: {
          email?: string
          is_active?: boolean | null
        }
      }
      contact_submissions: {
        Row: {
          id: string
          full_name: string
          email: string
          inquiry_type: string
          phone_number: string | null
          message: string
          agreed_to_policy: boolean
          submitted_at: string | null
        }
        Insert: {
          id?: string
          full_name: string
          email: string
          inquiry_type: string
          phone_number?: string | null
          message: string
          agreed_to_policy?: boolean
          submitted_at?: string | null
        }
        Update: {
          full_name?: string
          email?: string
          inquiry_type?: string
          phone_number?: string | null
          message?: string
          agreed_to_policy?: boolean
        }
      }
    }
  }
}

export type Profile = Database['public']['Tables']['profiles']['Row']
export type NewsletterSubscriber = Database['public']['Tables']['newsletter_subscribers']['Row']
export type ContactSubmission = Database['public']['Tables']['contact_submissions']['Row']

export interface UserWithProfile {
  id: string
  email: string | null
  created_at: string
  last_sign_in_at: string | null
  app_metadata: Record<string, unknown>
  user_metadata: Record<string, unknown>
  profile?: Profile | null
}
