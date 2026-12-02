import { supabase } from '@/lib/supabase'
import type {
  PaymentMethod,
  CreatePaymentMethodDto,
  UpdatePaymentMethodDto,
  ExpiringPaymentMethod,
  PaymentMethodWithUsage
} from '@/types/payment-method'
import type { Subscription } from '@/types'

/**
 * Get all payment methods for the current user
 */
export async function getPaymentMethods(): Promise<PaymentMethod[]> {
  const { data, error } = await supabase
    .from('payment_methods')
    .select('*')
    .eq('is_active', true)
    .order('is_default', { ascending: false })
    .order('created_at', { ascending: false })

  if (error) {
    throw error
  }

  return data || []
}

/**
 * Get payment methods with usage statistics
 */
export async function getPaymentMethodsWithUsage(): Promise<PaymentMethodWithUsage[]> {
  const { data, error } = await supabase
    .from('payment_methods')
    .select(`
      *,
      subscriptions (
        id,
        name,
        cost,
        currency,
        billing_cycle,
        next_billing_date,
        is_active,
        group_id,
        groups (
          name
        )
      )
    `)
    .eq('is_active', true)
    .order('is_default', { ascending: false })
    .order('created_at', { ascending: false })

  if (error) {
    throw error
  }

  // Transform the data to include computed fields
  return (data || []).map(paymentMethod => {
    const subscriptions = paymentMethod.subscriptions || []
    const activeSubscriptions = subscriptions.filter((sub: any) => sub.is_active)
    
    return {
      ...paymentMethod,
      subscriptions: undefined, // Remove the nested subscriptions
      linked_subscriptions: activeSubscriptions.length,
      total_monthly_cost: activeSubscriptions.reduce((total: number, sub: any) => {
        // Convert to monthly cost based on billing cycle
        let monthlyCost = sub.cost
        switch (sub.billing_cycle) {
          case 'yearly':
            monthlyCost = sub.cost / 12
            break
          case 'weekly':
            monthlyCost = sub.cost * 4.33 // ~4.33 weeks per month
            break
          case 'daily':
            monthlyCost = sub.cost * 30.44 // ~30.44 days per month
            break
          // 'monthly' stays as is
        }
        return total + monthlyCost
      }, 0),
      affected_subscriptions: activeSubscriptions.map((sub: any) => ({
        id: sub.id,
        name: sub.name,
        cost: sub.cost,
        currency: sub.currency,
        billing_cycle: sub.billing_cycle,
        next_billing_date: sub.next_billing_date,
        is_active: sub.is_active,
        group_id: sub.group_id,
        group_name: sub.groups?.name || null
      }))
    }
  })
}

/**
 * Get a single payment method by ID
 */
export async function getPaymentMethod(id: string): Promise<PaymentMethod | null> {
  const { data, error } = await supabase
    .from('payment_methods')
    .select('*')
    .eq('id', id)
    .eq('is_active', true)
    .single()

  if (error) {
    if (error.code === 'PGRST116') { // No rows returned
      return null
    }
    throw error
  }

  return data
}

/**
 * Create a new payment method
 */
export async function createPaymentMethod(paymentMethodData: CreatePaymentMethodDto): Promise<PaymentMethod> {
  const { data, error } = await supabase
    .from('payment_methods')
    .insert([paymentMethodData])
    .select('*')
    .single()

  if (error) {
    throw error
  }

  return data
}

/**
 * Update an existing payment method
 */
export async function updatePaymentMethod(
  id: string,
  paymentMethodData: UpdatePaymentMethodDto
): Promise<PaymentMethod> {
  const { data, error } = await supabase
    .from('payment_methods')
    .update({
      ...paymentMethodData,
      updated_at: new Date().toISOString()
    })
    .eq('id', id)
    .select('*')
    .single()

  if (error) {
    throw error
  }

  return data
}

/**
 * Delete a payment method (soft delete by setting is_active = false)
 */
export async function deletePaymentMethod(id: string): Promise<void> {
  // First check if there are any active subscriptions using this payment method
  const { data: subscriptions, error: subscriptionsError } = await supabase
    .from('subscriptions')
    .select('id, name')
    .eq('payment_method_id', id)
    .eq('is_active', true)

  if (subscriptionsError) {
    throw subscriptionsError
  }

  if (subscriptions && subscriptions.length > 0) {
    throw new Error(
      `Cannot delete payment method. It is currently being used by ${subscriptions.length} active subscription(s): ${subscriptions.map(s => s.name).join(', ')}`
    )
  }

  // Soft delete the payment method
  const { error } = await supabase
    .from('payment_methods')
    .update({
      is_active: false,
      is_default: false,
      updated_at: new Date().toISOString()
    })
    .eq('id', id)

  if (error) {
    throw error
  }
}

/**
 * Set a payment method as the default (uses database function)
 */
export async function setDefaultPaymentMethod(id: string): Promise<void> {
  const { data, error } = await supabase
    .rpc('set_default_payment_method', {
      payment_method_uuid: id
    })

  if (error) {
    throw error
  }

  if (!data) {
    throw new Error('Failed to set default payment method')
  }
}

/**
 * Get payment methods that are expiring within the specified number of days
 */
export async function getExpiringPaymentMethods(daysAhead: number = 30): Promise<ExpiringPaymentMethod[]> {
  const { data, error } = await supabase
    .rpc('get_expiring_payment_methods', {
      days_ahead: daysAhead
    })

  if (error) {
    throw error
  }

  return data || []
}

/**
 * Get all subscriptions affected by a payment method
 */
export async function getAffectedSubscriptions(paymentMethodId: string): Promise<Subscription[]> {
  const { data, error } = await supabase
    .rpc('get_affected_subscriptions', {
      payment_method_uuid: paymentMethodId
    })

  if (error) {
    throw error
  }

  return data || []
}

/**
 * Get payment methods that can be used for subscriptions (active, non-expired)
 */
export async function getAvailablePaymentMethods(): Promise<PaymentMethod[]> {
  const now = new Date()
  const currentYear = now.getFullYear()
  const currentMonth = now.getMonth() + 1

  const { data, error } = await supabase
    .from('payment_methods')
    .select('*')
    .eq('is_active', true)
    .or(`type.not.in.(credit_card,debit_card),and(expiration_year.gt.${currentYear}),and(expiration_year.eq.${currentYear},expiration_month.gte.${currentMonth})`)
    .order('is_default', { ascending: false })
    .order('name', { ascending: true })

  if (error) {
    throw error
  }

  return data || []
}

/**
 * Check if user has any payment methods
 */
export async function hasPaymentMethods(): Promise<boolean> {
  const { count, error } = await supabase
    .from('payment_methods')
    .select('id', { count: 'exact', head: true })
    .eq('is_active', true)

  if (error) {
    throw error
  }

  return (count || 0) > 0
}

/**
 * Validate payment method data before submission
 */
export function validatePaymentMethodData(data: CreatePaymentMethodDto | UpdatePaymentMethodDto): string[] {
  const errors: string[] = []

  // Common validations
  if ('name' in data && !data.name?.trim()) {
    errors.push('Payment method name is required')
  }

  if ('type' in data) {
    const type = data.type

    // Card-specific validations
    if (type === 'credit_card' || type === 'debit_card') {
      if (!data.card_name?.trim()) {
        errors.push('Name on card is required for card payments')
      }
      if (!data.last_four || !/^\d{4}$/.test(data.last_four)) {
        errors.push('Last 4 digits must be exactly 4 digits')
      }
      if (!data.card_type?.trim()) {
        errors.push('Card type is required')
      }
      if (!data.expiration_month || data.expiration_month < 1 || data.expiration_month > 12) {
        errors.push('Valid expiration month (1-12) is required')
      }
      if (!data.expiration_year || data.expiration_year < new Date().getFullYear()) {
        errors.push('Valid expiration year is required')
      }
      // Check if card is already expired
      if (data.expiration_month && data.expiration_year) {
        const now = new Date()
        const expiration = new Date(data.expiration_year, data.expiration_month - 1)
        if (expiration < now) {
          errors.push('Card has already expired')
        }
      }
    }

    // PayPal-specific validations
    if (type === 'paypal') {
      if (!data.paypal_email?.trim()) {
        errors.push('PayPal email is required')
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.paypal_email)) {
        errors.push('Valid PayPal email address is required')
      }
    }

    // Bank account-specific validations
    if (type === 'bank_account') {
      if (!data.bank_name?.trim()) {
        errors.push('Bank name is required for bank account payments')
      }
    }
  }

  return errors
}