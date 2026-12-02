import type { SupabaseClient } from '@supabase/supabase-js'
import type { DashboardMetrics, Subscription } from '@/types'
import { calculateMonthlyCost, calculateYearlyCost } from './subscriptions'

/**
 * Get comprehensive dashboard metrics including personal and group subscriptions
 */
export async function getDashboardMetrics(
  supabaseClient: SupabaseClient
): Promise<DashboardMetrics> {
  try {
    // Get all active subscriptions with group information
    const { data: subscriptions, error } = await supabaseClient
      .from('subscriptions')
      .select(`
        *,
        group:groups(id, name)
      `)
      .eq('is_active', true)

    if (error) {
      console.error('Error fetching dashboard subscriptions:', error)
      throw new Error(`Failed to fetch dashboard data: ${error.message}`)
    }

    const allSubscriptions = subscriptions || []

    // Separate personal and group subscriptions
    const personalSubscriptions = allSubscriptions.filter(sub => !sub.group_id)
    const groupSubscriptions = allSubscriptions.filter(sub => sub.group_id)

    // Calculate personal totals
    const personalMonthly = personalSubscriptions.reduce((total, sub) => {
      return total + calculateMonthlyCost(sub.cost, sub.billing_cycle)
    }, 0)

    const personalYearly = personalSubscriptions.reduce((total, sub) => {
      return total + calculateYearlyCost(sub.cost, sub.billing_cycle)
    }, 0)

    // Calculate group totals
    const groupMonthly = groupSubscriptions.reduce((total, sub) => {
      return total + calculateMonthlyCost(sub.cost, sub.billing_cycle)
    }, 0)

    const groupYearly = groupSubscriptions.reduce((total, sub) => {
      return total + calculateYearlyCost(sub.cost, sub.billing_cycle)
    }, 0)

    // Get upcoming payments (next 7 days)
    const upcomingPayments = await getUpcomingPayments(supabaseClient, 7)

    return {
      personalMonthly,
      personalYearly,
      groupMonthly,
      groupYearly,
      activeSubscriptions: allSubscriptions.length,
      dueThisWeek: upcomingPayments.length,
      upcomingPayments,
    }
  } catch (error) {
    console.error('Error in getDashboardMetrics:', error)
    throw error
  }
}

/**
 * Get subscriptions due within specified number of days
 */
export async function getUpcomingPayments(
  supabaseClient: SupabaseClient,
  days: number = 7
): Promise<Subscription[]> {
  const today = new Date()
  const targetDate = new Date()
  targetDate.setDate(today.getDate() + days)
  
  const todayString = today.toISOString().split('T')[0]
  const targetDateString = targetDate.toISOString().split('T')[0]

  const { data, error } = await supabaseClient
    .from('subscriptions')
    .select(`
      *,
      group:groups(id, name)
    `)
    .eq('is_active', true)
    .gte('next_billing_date', todayString)
    .lte('next_billing_date', targetDateString)
    .order('next_billing_date', { ascending: true })

  if (error) {
    console.error('Error fetching upcoming payments:', error)
    throw new Error(`Failed to fetch upcoming payments: ${error.message}`)
  }

  return data || []
}

/**
 * Get overdue subscriptions (past their billing date)
 */
export async function getOverduePayments(
  supabaseClient: SupabaseClient
): Promise<Subscription[]> {
  const today = new Date().toISOString().split('T')[0]

  const { data, error } = await supabaseClient
    .from('subscriptions')
    .select(`
      *,
      group:groups(id, name)
    `)
    .eq('is_active', true)
    .lt('next_billing_date', today)
    .order('next_billing_date', { ascending: true })

  if (error) {
    console.error('Error fetching overdue payments:', error)
    throw new Error(`Failed to fetch overdue payments: ${error.message}`)
  }

  return data || []
}

/**
 * Get subscription spending by category
 */
export async function getSpendingByCategory(
  supabaseClient: SupabaseClient,
  groupId?: string
): Promise<{ category: string; monthly: number; yearly: number; count: number }[]> {
  let query = supabaseClient
    .from('subscriptions')
    .select('category, cost, billing_cycle')
    .eq('is_active', true)

  if (groupId) {
    query = query.eq('group_id', groupId)
  } else {
    query = query.is('group_id', null)
  }

  const { data, error } = await query

  if (error) {
    console.error('Error fetching spending by category:', error)
    throw new Error(`Failed to fetch spending by category: ${error.message}`)
  }

  // Group by category and calculate totals
  const categoryMap = new Map<string, { monthly: number; yearly: number; count: number }>()

  data?.forEach(sub => {
    const category = sub.category || 'Other'
    const existing = categoryMap.get(category) || { monthly: 0, yearly: 0, count: 0 }
    
    existing.monthly += calculateMonthlyCost(sub.cost, sub.billing_cycle)
    existing.yearly += calculateYearlyCost(sub.cost, sub.billing_cycle)
    existing.count += 1
    
    categoryMap.set(category, existing)
  })

  return Array.from(categoryMap.entries()).map(([category, data]) => ({
    category,
    ...data,
  })).sort((a, b) => b.monthly - a.monthly)
}

/**
 * Get monthly spending trend (last 12 months)
 */
export async function getSpendingTrend(
  supabaseClient: SupabaseClient,
  groupId?: string
): Promise<{ month: string; amount: number }[]> {
  // For now, we'll return current monthly amount for each of the last 12 months
  // In a real implementation, you'd want to track historical spending data
  
  let query = supabaseClient
    .from('subscriptions')
    .select('cost, billing_cycle')
    .eq('is_active', true)

  if (groupId) {
    query = query.eq('group_id', groupId)
  } else {
    query = query.is('group_id', null)
  }

  const { data, error } = await query

  if (error) {
    console.error('Error fetching spending trend:', error)
    throw new Error(`Failed to fetch spending trend: ${error.message}`)
  }

  const currentMonthlyTotal = data?.reduce((total, sub) => {
    return total + calculateMonthlyCost(sub.cost, sub.billing_cycle)
  }, 0) || 0

  // Generate last 12 months
  const months = []
  const now = new Date()
  
  for (let i = 11; i >= 0; i--) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const monthName = date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
    
    months.push({
      month: monthName,
      amount: currentMonthlyTotal, // In real implementation, this would be historical data
    })
  }

  return months
}

/**
 * Get subscription statistics summary
 */
export async function getSubscriptionStats(
  supabaseClient: SupabaseClient
): Promise<{
  totalActive: number
  totalInactive: number
  averageMonthlyCost: number
  mostExpensive: Subscription | null
  oldestSubscription: Subscription | null
}> {
  // Get all subscriptions
  const { data: allSubscriptions, error: allError } = await supabaseClient
    .from('subscriptions')
    .select('*')

  if (allError) {
    console.error('Error fetching all subscriptions:', allError)
    throw new Error(`Failed to fetch subscription stats: ${allError.message}`)
  }

  const active = allSubscriptions?.filter(sub => sub.is_active) || []
  const inactive = allSubscriptions?.filter(sub => !sub.is_active) || []

  // Calculate average monthly cost
  const totalMonthlyCost = active.reduce((total, sub) => {
    return total + calculateMonthlyCost(sub.cost, sub.billing_cycle)
  }, 0)
  
  const averageMonthlyCost = active.length > 0 ? totalMonthlyCost / active.length : 0

  // Find most expensive subscription (by monthly cost)
  let mostExpensive: Subscription | null = null
  let highestMonthlyCost = 0

  active.forEach(sub => {
    const monthlyCost = calculateMonthlyCost(sub.cost, sub.billing_cycle)
    if (monthlyCost > highestMonthlyCost) {
      highestMonthlyCost = monthlyCost
      mostExpensive = sub
    }
  })

  // Find oldest active subscription
  const oldestSubscription = active.length > 0 
    ? active.reduce((oldest, current) => 
        new Date(current.created_at) < new Date(oldest.created_at) ? current : oldest
      )
    : null

  return {
    totalActive: active.length,
    totalInactive: inactive.length,
    averageMonthlyCost,
    mostExpensive,
    oldestSubscription,
  }
}