import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  getPaymentMethods,
  getPaymentMethodsWithUsage,
  getPaymentMethod,
  createPaymentMethod,
  updatePaymentMethod,
  deletePaymentMethod,
  setDefaultPaymentMethod,
  getExpiringPaymentMethods,
  getAffectedSubscriptions,
  getAvailablePaymentMethods,
  hasPaymentMethods,
  validatePaymentMethodData
} from '@/services/payment-methods'
import type {
  PaymentMethod,
  CreatePaymentMethodDto,
  UpdatePaymentMethodDto
} from '@/types/payment-method'

// Query keys
export const paymentMethodsKeys = {
  all: ['payment-methods'] as const,
  lists: () => [...paymentMethodsKeys.all, 'list'] as const,
  list: (filters: Record<string, any>) => [...paymentMethodsKeys.lists(), { filters }] as const,
  details: () => [...paymentMethodsKeys.all, 'detail'] as const,
  detail: (id: string) => [...paymentMethodsKeys.details(), id] as const,
  withUsage: () => [...paymentMethodsKeys.all, 'with-usage'] as const,
  expiring: (days: number) => [...paymentMethodsKeys.all, 'expiring', days] as const,
  available: () => [...paymentMethodsKeys.all, 'available'] as const,
  hasAny: () => [...paymentMethodsKeys.all, 'has-any'] as const,
  affectedSubscriptions: (id: string) => [...paymentMethodsKeys.detail(id), 'affected-subscriptions'] as const
}

/**
 * Get all payment methods for the current user
 */
export function usePaymentMethods() {
  return useQuery({
    queryKey: paymentMethodsKeys.lists(),
    queryFn: getPaymentMethods,
    staleTime: 15 * 60 * 1000, // 15 minutes
    gcTime: 60 * 60 * 1000, // 1 hour
  })
}

/**
 * Get payment methods with usage statistics
 */
export function usePaymentMethodsWithUsage() {
  return useQuery({
    queryKey: paymentMethodsKeys.withUsage(),
    queryFn: getPaymentMethodsWithUsage,
    staleTime: 15 * 60 * 1000, // 15 minutes
    gcTime: 60 * 60 * 1000, // 1 hour
  })
}

/**
 * Get a single payment method by ID
 */
export function usePaymentMethod(id: string | undefined) {
  return useQuery({
    queryKey: paymentMethodsKeys.detail(id || ''),
    queryFn: () => (id ? getPaymentMethod(id) : Promise.resolve(null)),
    enabled: !!id,
    staleTime: 15 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
  })
}

/**
 * Get payment methods available for new subscriptions (active, non-expired)
 */
export function useAvailablePaymentMethods() {
  return useQuery({
    queryKey: paymentMethodsKeys.available(),
    queryFn: getAvailablePaymentMethods,
    staleTime: 5 * 60 * 1000, // 5 minutes (fresher for subscription forms)
    gcTime: 30 * 60 * 1000, // 30 minutes
  })
}

/**
 * Check if user has any payment methods
 */
export function useHasPaymentMethods() {
  return useQuery({
    queryKey: paymentMethodsKeys.hasAny(),
    queryFn: hasPaymentMethods,
    staleTime: 15 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
  })
}

/**
 * Get payment methods expiring within specified days
 */
export function useExpiringPaymentMethods(daysAhead: number = 30) {
  return useQuery({
    queryKey: paymentMethodsKeys.expiring(daysAhead),
    queryFn: () => getExpiringPaymentMethods(daysAhead),
    staleTime: 60 * 60 * 1000, // 1 hour
    gcTime: 2 * 60 * 60 * 1000, // 2 hours
  })
}

/**
 * Get subscriptions affected by a payment method
 */
export function useAffectedSubscriptions(paymentMethodId: string | undefined) {
  return useQuery({
    queryKey: paymentMethodsKeys.affectedSubscriptions(paymentMethodId || ''),
    queryFn: () => (paymentMethodId ? getAffectedSubscriptions(paymentMethodId) : Promise.resolve([])),
    enabled: !!paymentMethodId,
    staleTime: 15 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
  })
}

/**
 * Create a new payment method
 */
export function useCreatePaymentMethod() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: CreatePaymentMethodDto) => {
      // Validate data before submission
      const validationErrors = validatePaymentMethodData(data)
      if (validationErrors.length > 0) {
        throw new Error(`Validation failed: ${validationErrors.join(', ')}`)
      }
      return createPaymentMethod(data)
    },
    onSuccess: (newPaymentMethod) => {
      // Invalidate and refetch payment methods queries
      queryClient.invalidateQueries({ queryKey: paymentMethodsKeys.all })
      
      // Update the cache with the new payment method
      queryClient.setQueryData(
        paymentMethodsKeys.detail(newPaymentMethod.id),
        newPaymentMethod
      )
      
      // If this is set as default, invalidate available payment methods
      // since the ordering might have changed
      if (newPaymentMethod.is_default) {
        queryClient.invalidateQueries({ queryKey: paymentMethodsKeys.available() })
      }
    },
    onError: (error: Error) => {
      console.error('Failed to create payment method:', error)
    }
  })
}

/**
 * Update an existing payment method
 */
export function useUpdatePaymentMethod() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdatePaymentMethodDto }) => {
      // Validate data before submission
      const validationErrors = validatePaymentMethodData(data)
      if (validationErrors.length > 0) {
        throw new Error(`Validation failed: ${validationErrors.join(', ')}`)
      }
      return updatePaymentMethod(id, data)
    },
    onSuccess: (updatedPaymentMethod) => {
      // Invalidate all payment method queries
      queryClient.invalidateQueries({ queryKey: paymentMethodsKeys.all })
      
      // Update the specific payment method in cache
      queryClient.setQueryData(
        paymentMethodsKeys.detail(updatedPaymentMethod.id),
        updatedPaymentMethod
      )
    },
    onError: (error: Error) => {
      console.error('Failed to update payment method:', error)
    }
  })
}

/**
 * Delete a payment method
 */
export function useDeletePaymentMethod() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: deletePaymentMethod,
    onSuccess: (_, deletedId) => {
      // Remove from all caches
      queryClient.invalidateQueries({ queryKey: paymentMethodsKeys.all })
      
      // Remove the specific payment method from cache
      queryClient.removeQueries({ queryKey: paymentMethodsKeys.detail(deletedId) })
      
      // Also invalidate affected subscriptions cache for this payment method
      queryClient.removeQueries({ 
        queryKey: paymentMethodsKeys.affectedSubscriptions(deletedId) 
      })
      
      // Invalidate subscriptions cache since they might reference this payment method
      queryClient.invalidateQueries({ queryKey: ['subscriptions'] })
    },
    onError: (error: Error) => {
      console.error('Failed to delete payment method:', error)
    }
  })
}

/**
 * Set a payment method as default
 */
export function useSetDefaultPaymentMethod() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: setDefaultPaymentMethod,
    onSuccess: () => {
      // Invalidate all payment methods queries since default status changed
      queryClient.invalidateQueries({ queryKey: paymentMethodsKeys.all })
      
      // The available payment methods order will change, so invalidate that too
      queryClient.invalidateQueries({ queryKey: paymentMethodsKeys.available() })
    },
    onError: (error: Error) => {
      console.error('Failed to set default payment method:', error)
    }
  })
}

/**
 * Optimistic updates for payment method mutations
 */
export function useOptimisticPaymentMethodUpdate() {
  const queryClient = useQueryClient()

  const updatePaymentMethodOptimistically = (
    id: string,
    updates: Partial<PaymentMethod>
  ) => {
    // Cancel any outgoing refetches
    queryClient.cancelQueries({ queryKey: paymentMethodsKeys.detail(id) })

    // Snapshot the previous value
    const previousPaymentMethod = queryClient.getQueryData<PaymentMethod>(
      paymentMethodsKeys.detail(id)
    )

    // Optimistically update to the new value
    queryClient.setQueryData<PaymentMethod>(
      paymentMethodsKeys.detail(id),
      (old) => (old ? { ...old, ...updates } : undefined)
    )

    // Return rollback function
    return () => {
      queryClient.setQueryData(paymentMethodsKeys.detail(id), previousPaymentMethod)
    }
  }

  return { updatePaymentMethodOptimistically }
}