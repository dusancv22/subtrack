import { createClient } from '@supabase/supabase-js'
import { SUPABASE_CONFIG } from '@/constants'

if (!SUPABASE_CONFIG.url || !SUPABASE_CONFIG.anonKey) {
  throw new Error('Missing Supabase environment variables')
}

// Main Supabase client with auth persistence
export const supabase = createClient(SUPABASE_CONFIG.url, SUPABASE_CONFIG.anonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
  },
})

// Database types for better TypeScript support
export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string
          email: string
          full_name: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          email: string
          full_name?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string
          full_name?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      groups: {
        Row: {
          id: string
          name: string
          description: string | null
          created_by: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          description?: string | null
          created_by: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          description?: string | null
          created_by?: string
          created_at?: string
          updated_at?: string
        }
      }
      group_members: {
        Row: {
          id: string
          group_id: string
          user_id: string
          joined_at: string
        }
        Insert: {
          id?: string
          group_id: string
          user_id: string
          joined_at?: string
        }
        Update: {
          id?: string
          group_id?: string
          user_id?: string
          joined_at?: string
        }
      }
      subscriptions: {
        Row: {
          id: string
          user_id: string
          group_id: string | null
          name: string
          description: string | null
          cost: number
          currency: string
          billing_cycle: 'monthly' | 'yearly' | 'weekly' | 'daily'
          next_billing_date: string
          is_active: boolean
          category: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          group_id?: string | null
          name: string
          description?: string | null
          cost: number
          currency: string
          billing_cycle: 'monthly' | 'yearly' | 'weekly' | 'daily'
          next_billing_date: string
          is_active?: boolean
          category?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          group_id?: string | null
          name?: string
          description?: string | null
          cost?: number
          currency?: string
          billing_cycle?: 'monthly' | 'yearly' | 'weekly' | 'daily'
          next_billing_date?: string
          is_active?: boolean
          category?: string | null
          created_at?: string
          updated_at?: string
        }
      }
    }
  }
}