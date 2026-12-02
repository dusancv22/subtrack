import type { PaymentMethod } from './payment-method'

// Database types
export interface User {
  id: string
  email: string
  full_name: string | null
  created_at: string
  updated_at: string
}

export interface Group {
  id: string
  name: string
  description: string | null
  created_by: string
  created_at: string
  updated_at: string
}

export interface GroupMember {
  id: string
  group_id: string
  user_id: string
  joined_at: string
}

export interface Subscription {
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
  url: string | null
  payment_method_id: string | null
  created_at: string
  updated_at: string
  // Soft-delete timestamp (subscriptions.archived_at); present when selected with `*`
  archived_at?: string | null
  // Optional joined data
  payment_method?: PaymentMethod | null
  // Joined via users!created_by in getAllUserSubscriptions
  creator?: Pick<User, 'id' | 'email' | 'full_name'> | null
}

// UI types
export interface DashboardMetrics {
  personalMonthly: number
  personalYearly: number
  groupMonthly: number
  groupYearly: number
  activeSubscriptions: number
  dueThisWeek: number
  upcomingPayments: Subscription[]
}

export interface UpcomingSubscription extends Subscription {
  daysUntilDue: number
  isGroupSubscription: boolean
  groupName?: string
}

// DTO types for API operations
export interface CreateSubscriptionDto {
  name: string
  description?: string
  cost: number
  currency?: string
  billing_cycle: 'monthly' | 'yearly' | 'weekly' | 'daily'
  next_billing_date: string
  category?: string
  group_id?: string
  payment_method_id?: string
}

export interface UpdateSubscriptionDto {
  name?: string
  description?: string
  cost?: number
  currency?: string
  billing_cycle?: 'monthly' | 'yearly' | 'weekly' | 'daily'
  next_billing_date?: string
  category?: string
  is_active?: boolean
  payment_method_id?: string
}

// Form types
export interface CreateSubscriptionForm {
  name: string
  description?: string
  cost: number
  currency: string
  billing_cycle: Subscription['billing_cycle']
  next_billing_date: string
  category?: string
  group_id?: string | null
  payment_method_id?: string | null
}

export interface CreateGroupForm {
  name: string
  description?: string
}

export interface InviteMemberForm {
  email: string
}

// API response types
export interface ApiResponse<T> {
  data: T
  error?: string
}

export interface PaginatedResponse<T> {
  data: T[]
  count: number
  hasMore: boolean
}

// Clerk integration types
export interface ClerkUser {
  id: string
  emailAddresses: Array<{ emailAddress: string }>
  fullName?: string | null
  firstName?: string | null
  lastName?: string | null
  imageUrl?: string
  createdAt?: number
  updatedAt?: number
}

// Auth state interface (matches the one in useAuth hook)
export interface AuthState {
  user: User | null
  isLoaded: boolean
  isSignedIn: boolean
  supabaseClient: any // SupabaseClient from @supabase/supabase-js
  signOut: () => Promise<void>
  isLoading: boolean
  error: Error | null
  refetch: () => void
  userId: string | null
  email: string | null
  fullName: string | null
  clerkUser: ClerkUser | null
}

// Toast types
export * from './toast'

// Payment method types
export * from './payment-method'