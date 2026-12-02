import type { SupabaseClient } from '@supabase/supabase-js'
import type { 
  Subscription, 
  CreateSubscriptionDto, 
  UpdateSubscriptionDto,
  UpcomingSubscription 
} from '@/types'

/**
 * Get subscriptions for a user (personal or group)
 */
export async function getSubscriptions(
  supabaseClient: SupabaseClient,
  groupId?: string
): Promise<Subscription[]> {
  let query = supabaseClient
    .from('subscriptions')
    .select(`
      *,
      payment_method:payment_methods(id, type, name, card_name, last_four, card_type, paypal_email, bank_name, is_active)
    `)
    .eq('is_active', true)
    .order('next_billing_date', { ascending: true })

  if (groupId) {
    query = query.eq('group_id', groupId)
  } else {
    query = query.is('group_id', null) // Personal subscriptions only
  }

  const { data, error } = await query

  if (error) {
    console.error('Error fetching subscriptions:', error)
    throw new Error(`Failed to fetch subscriptions: ${error.message}`)
  }

  return data || []
}

/**
 * Get all subscriptions for a user (both personal and group)
 */
export async function getAllUserSubscriptions(
  supabaseClient: SupabaseClient
): Promise<Subscription[]> {
  const { data, error } = await supabaseClient
    .from('subscriptions')
    .select(`
      *,
      group:groups(id, name),
      creator:users!created_by(id, email, full_name),
      payment_method:payment_methods(id, type, name, card_name, last_four, card_type, paypal_email, bank_name, is_active)
    `)
    .or('archived_at.is.null,is_active.eq.true')
    .order('next_billing_date', { ascending: true })

  if (error) {
    console.error('Error fetching all user subscriptions:', error)
    throw new Error(`Failed to fetch subscriptions: ${error.message}`)
  }

  return data || []
}

/**
 * Create a new subscription
 */
export async function createSubscription(
  supabaseClient: SupabaseClient,
  subscription: CreateSubscriptionDto
): Promise<Subscription> {
  // Get the current user
  const { data: { user } } = await supabaseClient.auth.getUser()
  
  if (!user) {
    throw new Error('User not authenticated')
  }

  const subscriptionData = {
    ...subscription,
    currency: subscription.currency || 'USD',
    is_active: true,
    user_id: user.id,
    created_by: user.id, // Track who created the subscription
  }

  const { data, error } = await supabaseClient
    .from('subscriptions')
    .insert(subscriptionData)
    .select()
    .single()

  if (error) {
    console.error('Error creating subscription:', error)
    throw new Error(`Failed to create subscription: ${error.message}`)
  }

  return data
}

/**
 * Update an existing subscription
 */
export async function updateSubscription(
  supabaseClient: SupabaseClient,
  id: string,
  updates: UpdateSubscriptionDto
): Promise<Subscription> {
  const { data, error } = await supabaseClient
    .from('subscriptions')
    .update(updates)
    .eq('id', id)
    .select()
    .single()

  if (error) {
    console.error('Error updating subscription:', error)
    throw new Error(`Failed to update subscription: ${error.message}`)
  }

  return data
}

/**
 * Delete a subscription (soft delete by setting is_active to false)
 */
export async function deleteSubscription(
  supabaseClient: SupabaseClient,
  id: string
): Promise<void> {
  const { error } = await supabaseClient
    .from('subscriptions')
    .update({ is_active: false })
    .eq('id', id)

  if (error) {
    console.error('Error deleting subscription:', error)
    throw new Error(`Failed to delete subscription: ${error.message}`)
  }
}

/**
 * Get subscriptions due within specified number of days
 */
export async function getUpcomingSubscriptions(
  supabaseClient: SupabaseClient,
  days: number = 7
): Promise<UpcomingSubscription[]> {
  const targetDate = new Date()
  targetDate.setDate(targetDate.getDate() + days)
  const targetDateString = targetDate.toISOString().split('T')[0]

  const { data, error } = await supabaseClient
    .from('subscriptions')
    .select(`
      *,
      group:groups(id, name),
      payment_method:payment_methods(id, type, name, card_name, last_four, card_type, paypal_email, bank_name, is_active)
    `)
    .eq('is_active', true)
    .lte('next_billing_date', targetDateString)
    .order('next_billing_date', { ascending: true })

  if (error) {
    console.error('Error fetching upcoming subscriptions:', error)
    throw new Error(`Failed to fetch upcoming subscriptions: ${error.message}`)
  }

  const today = new Date()
  return (data || []).map(subscription => {
    const billingDate = new Date(subscription.next_billing_date)
    const daysUntilDue = Math.ceil((billingDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
    
    return {
      ...subscription,
      daysUntilDue,
      isGroupSubscription: !!subscription.group_id,
      groupName: subscription.group?.name,
    }
  })
}

/**
 * Get subscription by ID
 */
export async function getSubscriptionById(
  supabaseClient: SupabaseClient,
  id: string
): Promise<Subscription | null> {
  const { data, error } = await supabaseClient
    .from('subscriptions')
    .select(`
      *,
      payment_method:payment_methods(id, type, name, card_name, last_four, card_type, paypal_email, bank_name, is_active)
    `)
    .eq('id', id)
    .single()

  if (error) {
    if (error.code === 'PGRST116') {
      return null // Not found
    }
    console.error('Error fetching subscription:', error)
    throw new Error(`Failed to fetch subscription: ${error.message}`)
  }

  return data
}

/**
 * Calculate monthly cost for a subscription based on billing cycle
 */
export function calculateMonthlyCost(cost: number, billingCycle: string): number {
  switch (billingCycle) {
    case 'daily':
      return cost * 30.44 // Average days per month
    case 'weekly':
      return cost * 4.33 // Average weeks per month
    case 'monthly':
      return cost
    case 'yearly':
      return cost / 12
    default:
      return cost
  }
}

/**
 * Calculate yearly cost for a subscription based on billing cycle
 */
export function calculateYearlyCost(cost: number, billingCycle: string): number {
  switch (billingCycle) {
    case 'daily':
      return cost * 365
    case 'weekly':
      return cost * 52
    case 'monthly':
      return cost * 12
    case 'yearly':
      return cost
    default:
      return cost * 12
  }
}

/**
 * Archive a subscription (soft delete)
 */
export async function archiveSubscription(
  supabaseClient: SupabaseClient,
  id: string
): Promise<Subscription> {
  const { data, error } = await supabaseClient
    .rpc('archive_subscription', { p_subscription_id: id })

  if (error) {
    console.error('Error archiving subscription:', error)
    throw new Error(`Failed to archive subscription: ${error.message}`)
  }

  return data
}

/**
 * Restore an archived subscription
 */
export async function restoreSubscription(
  supabaseClient: SupabaseClient,
  id: string
): Promise<Subscription> {
  const { data, error } = await supabaseClient
    .rpc('restore_subscription', { p_subscription_id: id })

  if (error) {
    console.error('Error restoring subscription:', error)
    throw new Error(`Failed to restore subscription: ${error.message}`)
  }

  return data
}

/**
 * Get subscription details with creator information
 */
export async function getSubscriptionDetails(
  supabaseClient: SupabaseClient,
  id: string
): Promise<any> {
  const { data, error } = await supabaseClient
    .rpc('get_subscription_details', { p_subscription_id: id })

  if (error) {
    console.error('Error fetching subscription details:', error)
    throw new Error(`Failed to fetch subscription details: ${error.message}`)
  }

  return data
}