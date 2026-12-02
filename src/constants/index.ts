// Billing cycles
export const BILLING_CYCLES = [
  { value: 'monthly', label: 'Monthly' },
  { value: 'yearly', label: 'Yearly' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'daily', label: 'Daily' },
] as const

// Currencies
export const CURRENCIES = [
  { value: 'USD', label: 'USD ($)', symbol: '$' },
  { value: 'EUR', label: 'EUR (€)', symbol: '€' },
  { value: 'GBP', label: 'GBP (£)', symbol: '£' },
  { value: 'CAD', label: 'CAD (C$)', symbol: 'C$' },
] as const

// Subscription categories
export const SUBSCRIPTION_CATEGORIES = [
  'Entertainment',
  'Software',
  'Utilities',
  'Health & Fitness',
  'Education',
  'News & Media',
  'Gaming',
  'Music',
  'Cloud Storage',
  'Other',
] as const

// Date formats
export const DATE_FORMATS = {
  display: 'MMM dd, yyyy',
  input: 'yyyy-MM-dd',
  full: 'EEEE, MMMM dd, yyyy',
} as const

// Query keys for React Query
export const QUERY_KEYS = {
  user: ['user'] as const,
  subscriptions: ['subscriptions'] as const,
  groups: ['groups'] as const,
  groupMembers: (groupId: string) => ['groups', groupId, 'members'] as const,
  groupStats: (groupId: string) => ['groups', groupId, 'stats'] as const,
  dashboardMetrics: ['dashboard', 'metrics'] as const,
  upcomingSubscriptions: ['subscriptions', 'upcoming'] as const,
  overdueSubscriptions: ['subscriptions', 'overdue'] as const,
  spendingByCategory: ['dashboard', 'spending-by-category'] as const,
  spendingTrend: ['dashboard', 'spending-trend'] as const,
  subscriptionStats: ['dashboard', 'subscription-stats'] as const,
} as const

// Local storage keys
export const STORAGE_KEYS = {
  theme: 'subtrack-theme',
  currency: 'subtrack-currency',
  notifications: 'subtrack-notifications',
} as const

// Supabase configuration
export const SUPABASE_CONFIG = {
  url: import.meta.env.VITE_SUPABASE_URL,
  anonKey: import.meta.env.VITE_SUPABASE_ANON_KEY,
} as const