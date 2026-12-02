import { CURRENCIES } from '@/constants'
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

// Utility for merging CSS classes with Tailwind
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Currency formatting
export function formatCurrency(amount: number, currency = 'USD'): string {
  const currencyInfo = CURRENCIES.find(c => c.value === currency)
  const symbol = currencyInfo?.symbol || '$'
  
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount).replace(/^[^\d-]*/, symbol)
}

// Date formatting
export function formatDate(date: string | Date, format: 'short' | 'long' = 'short'): string {
  const dateObj = typeof date === 'string' ? new Date(date) : date
  
  if (format === 'long') {
    return dateObj.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  }
  
  return dateObj.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

// Calculate days until a date
export function daysUntil(date: string | Date): number {
  const targetDate = typeof date === 'string' ? new Date(date) : date
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  targetDate.setHours(0, 0, 0, 0)
  
  const diffTime = targetDate.getTime() - today.getTime()
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24))
}

// Check if a date is within the next 7 days
export function isDueSoon(date: string | Date): boolean {
  const days = daysUntil(date)
  return days >= 0 && days <= 7
}

// Generate a random ID (for temporary use before database saves)
export function generateId(): string {
  return Math.random().toString(36).substring(2) + Date.now().toString(36)
}

// Capitalize first letter
export function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase()
}

// Truncate text
export function truncate(text: string, length = 100): string {
  if (text.length <= length) return text
  return text.substring(0, length).trim() + '...'
}

// Validate email
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email)
}

// Calculate monthly equivalent for different billing cycles
export function calculateMonthlyEquivalent(amount: number, cycle: string): number {
  switch (cycle) {
    case 'daily':
      return amount * 30.44 // Average days per month
    case 'weekly':
      return amount * 4.33 // Average weeks per month
    case 'monthly':
      return amount
    case 'yearly':
      return amount / 12
    default:
      return amount
  }
}

// Calculate yearly equivalent for different billing cycles
export function calculateYearlyEquivalent(amount: number, cycle: string): number {
  switch (cycle) {
    case 'daily':
      return amount * 365
    case 'weekly':
      return amount * 52
    case 'monthly':
      return amount * 12
    case 'yearly':
      return amount
    default:
      return amount
  }
}

// Sort subscriptions by next billing date
export function sortByNextBilling<T extends { next_billing_date: string }>(
  subscriptions: T[]
): T[] {
  return [...subscriptions].sort(
    (a, b) => new Date(a.next_billing_date).getTime() - new Date(b.next_billing_date).getTime()
  )
}

// Group subscriptions by category
export function groupByCategory<T extends { category: string | null }>(
  subscriptions: T[]
): Record<string, T[]> {
  return subscriptions.reduce((groups, subscription) => {
    const category = subscription.category || 'Other'
    if (!groups[category]) {
      groups[category] = []
    }
    groups[category].push(subscription)
    return groups
  }, {} as Record<string, T[]>)
}

// Calculate next billing date based on current date and billing cycle
export function calculateNextBillingDate(
  currentDate: string | Date,
  billingCycle: 'daily' | 'weekly' | 'monthly' | 'yearly'
): string {
  const date = new Date(currentDate)
  
  switch (billingCycle) {
    case 'daily':
      date.setDate(date.getDate() + 1)
      break
    case 'weekly':
      date.setDate(date.getDate() + 7)
      break
    case 'monthly':
      date.setMonth(date.getMonth() + 1)
      break
    case 'yearly':
      date.setFullYear(date.getFullYear() + 1)
      break
  }
  
  return date.toISOString().split('T')[0]
}

// Get relative time description (e.g., "in 3 days", "yesterday")
export function getRelativeTime(date: string | Date): string {
  const targetDate = typeof date === 'string' ? new Date(date) : date
  const today = new Date()
  const diffTime = targetDate.getTime() - today.getTime()
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
  
  if (diffDays === 0) return 'Today'
  if (diffDays === 1) return 'Tomorrow'
  if (diffDays === -1) return 'Yesterday'
  if (diffDays > 1) return `in ${diffDays} days`
  if (diffDays < -1) return `${Math.abs(diffDays)} days ago`
  
  return formatDate(date)
}

// Get urgency level for subscription due dates
export function getSubscriptionUrgency(date: string | Date): 'overdue' | 'urgent' | 'warning' | 'normal' {
  const days = daysUntil(date)
  
  if (days < 0) return 'overdue'
  if (days <= 1) return 'urgent'
  if (days <= 7) return 'warning'
  return 'normal'
}

// Format billing cycle for display
export function formatBillingCycle(cycle: string): string {
  const cycles = {
    daily: 'Daily',
    weekly: 'Weekly', 
    monthly: 'Monthly',
    yearly: 'Yearly',
  }
  return cycles[cycle as keyof typeof cycles] || cycle
}

// Get billing cycle multiplier for calculations
export function getBillingCycleMultiplier(cycle: string): { monthly: number; yearly: number } {
  switch (cycle) {
    case 'daily':
      return { monthly: 30.44, yearly: 365 }
    case 'weekly':
      return { monthly: 4.33, yearly: 52 }
    case 'monthly':
      return { monthly: 1, yearly: 12 }
    case 'yearly':
      return { monthly: 1/12, yearly: 1 }
    default:
      return { monthly: 1, yearly: 12 }
  }
}

// Parse and handle Supabase errors
export function parseSupabaseError(error: any): { message: string; code?: string } {
  if (!error) return { message: 'An unknown error occurred' }
  
  // Handle Supabase specific errors
  if (error.code) {
    switch (error.code) {
      case 'PGRST116':
        return { message: 'Record not found', code: error.code }
      case '23505':
        return { message: 'This record already exists', code: error.code }
      case '23514':
        return { message: 'Invalid data provided', code: error.code }
      case '42501':
        return { message: 'Access denied', code: error.code }
      default:
        return { message: error.message || 'Database error occurred', code: error.code }
    }
  }
  
  // Handle authentication errors
  if (error.message?.includes('JWT') || error.message?.includes('authentication')) {
    return { message: 'Please sign in again to continue', code: 'AUTH_ERROR' }
  }
  
  // Handle network errors
  if (error.message?.includes('fetch') || error.message?.includes('network')) {
    return { message: 'Network error. Please check your connection.', code: 'NETWORK_ERROR' }
  }
  
  return { message: error.message || 'An error occurred', code: error.code }
}

// Debounce function for search/input handling
export function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout
  
  return (...args: Parameters<T>) => {
    clearTimeout(timeout)
    timeout = setTimeout(() => func(...args), wait)
  }
}

// Local storage helpers with error handling
export function getStorageItem(key: string, defaultValue: any = null) {
  try {
    const item = localStorage.getItem(key)
    return item ? JSON.parse(item) : defaultValue
  } catch (error) {
    console.warn(`Error reading from localStorage:`, error)
    return defaultValue
  }
}

export function setStorageItem(key: string, value: any) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch (error) {
    console.warn(`Error writing to localStorage:`, error)
  }
}

export function removeStorageItem(key: string) {
  try {
    localStorage.removeItem(key)
  } catch (error) {
    console.warn(`Error removing from localStorage:`, error)
  }
}

// Export payment notification utilities
export * from './payment-notifications'

// Export enhanced localStorage utilities  
export * from './localStorage'