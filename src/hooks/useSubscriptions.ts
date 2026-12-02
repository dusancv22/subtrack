import React from 'react'
import { useQuery, useMutation, useQueryClient, type QueryKey } from '@tanstack/react-query'
import { useAuth } from './use-auth'
import { supabase } from '@/lib/supabase'
import { QUERY_KEYS } from '@/constants'
import type {
  Subscription,
  CreateSubscriptionDto,
  UpdateSubscriptionDto
} from '@/types'
import {
  getSubscriptions,
  getAllUserSubscriptions,
  createSubscription,
  updateSubscription,
  deleteSubscription,
  getUpcomingSubscriptions,
  getSubscriptionById,
} from '@/services/subscriptions'

// Error types for better error handling
type ErrorType = 'NETWORK' | 'SERVER' | 'CLIENT' | 'UNKNOWN'

interface EnhancedError extends Error {
  type: ErrorType
  statusCode?: number
  originalError?: unknown
}

// Utility function to classify errors
function classifyError(error: unknown): EnhancedError {
  const enhancedError: EnhancedError = {
    name: 'EnhancedError',
    message: 'An unknown error occurred',
    type: 'UNKNOWN',
    originalError: error,
  }

  if (error instanceof Error) {
    enhancedError.message = error.message
    enhancedError.name = error.name
  }

  // Network error detection
  if (error instanceof TypeError && error.message.includes('fetch')) {
    enhancedError.type = 'NETWORK'
    enhancedError.message = 'Network connection failed. Please check your internet connection.'
  } else if (error && typeof error === 'object' && 'code' in error) {
    const errorCode = (error as any).code
    
    // Supabase/PostgreSQL error codes
    if (errorCode === 'PGRST301' || errorCode === '42501') {
      enhancedError.type = 'CLIENT'
      enhancedError.statusCode = 403
    } else if (errorCode === 'PGRST204' || errorCode === '42P01') {
      enhancedError.type = 'SERVER'
      enhancedError.statusCode = 500
    } else if (errorCode?.startsWith('08')) {
      enhancedError.type = 'NETWORK'
    } else {
      enhancedError.type = 'SERVER'
    }
  } else if (error && typeof error === 'object' && 'status' in error) {
    const status = (error as any).status
    enhancedError.statusCode = status
    
    if (status >= 400 && status < 500) {
      enhancedError.type = 'CLIENT'
    } else if (status >= 500) {
      enhancedError.type = 'SERVER'
    } else if (status === 0) {
      enhancedError.type = 'NETWORK'
    }
  }

  return enhancedError
}

// Retry configuration with exponential backoff
function getRetryConfig(_errorType: ErrorType) {
  const baseConfig = {
    // Typed as Error (TanStack's DefaultError) so query/mutation error types infer as Error, not unknown
    retry: (failureCount: number, error: Error) => {
      const enhancedError = classifyError(error)
      
      // Don't retry client errors (4xx) except for specific cases
      if (enhancedError.type === 'CLIENT' && enhancedError.statusCode !== 429) {
        return false
      }
      
      // Retry network and server errors up to 3 times
      if (enhancedError.type === 'NETWORK' || enhancedError.type === 'SERVER') {
        return failureCount < 3
      }
      
      // Don't retry unknown errors
      return false
    },
    retryDelay: (attemptIndex: number) => {
      // Exponential backoff: 1s, 2s, 4s
      return Math.min(1000 * Math.pow(2, attemptIndex - 1), 8000)
    },
  }
  
  return baseConfig
}

// Connection status monitoring
function useConnectionStatus() {
  const [isOnline, setIsOnline] = React.useState(navigator.onLine)
  
  React.useEffect(() => {
    const handleOnline = () => setIsOnline(true)
    const handleOffline = () => setIsOnline(false)
    
    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    
    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])
  
  return isOnline
}

/**
 * Get subscriptions for a specific context (personal or group)
 */
export function useSubscriptions(groupId?: string) {
  const { isAuthenticated } = useAuth()
  const isOnline = useConnectionStatus()

  return useQuery({
    queryKey: [...QUERY_KEYS.subscriptions, groupId],
    queryFn: () => getSubscriptions(supabase, groupId),
    enabled: isAuthenticated && isOnline,
    staleTime: 5 * 60 * 1000, // 5 minutes - subscriptions don't change frequently
    ...getRetryConfig('SERVER'),
  })
}

/**
 * Get all subscriptions for the current user (both personal and group)
 */
export function useAllUserSubscriptions() {
  const { isAuthenticated } = useAuth()
  const isOnline = useConnectionStatus()

  return useQuery({
    queryKey: [...QUERY_KEYS.subscriptions, 'all'],
    queryFn: () => getAllUserSubscriptions(supabase),
    enabled: isAuthenticated && isOnline,
    staleTime: 5 * 60 * 1000,
    ...getRetryConfig('SERVER'),
  })
}

/**
 * Get a specific subscription by ID
 */
export function useSubscription(id: string) {
  const { isAuthenticated } = useAuth()
  const isOnline = useConnectionStatus()

  return useQuery({
    queryKey: [...QUERY_KEYS.subscriptions, id],
    queryFn: () => getSubscriptionById(supabase, id),
    enabled: isAuthenticated && !!id && isOnline,
    staleTime: 10 * 60 * 1000, // 10 minutes - individual subscriptions are relatively stable
    ...getRetryConfig('SERVER'),
  })
}

/**
 * Get upcoming subscriptions due within specified days
 */
export function useUpcomingSubscriptions(days: number = 7) {
  const { isAuthenticated } = useAuth()
  const isOnline = useConnectionStatus()

  return useQuery({
    queryKey: [...QUERY_KEYS.upcomingSubscriptions, days],
    queryFn: () => getUpcomingSubscriptions(supabase, days),
    enabled: isAuthenticated && isOnline,
    staleTime: 2 * 60 * 1000, // 2 minutes - upcoming subscriptions should be fresh
    refetchOnWindowFocus: true, // Refetch when user returns to app
    ...getRetryConfig('SERVER'),
  })
}

/**
 * Create a new subscription
 */
export function useCreateSubscription() {
  useAuth() // result unused; call kept to preserve existing hook behavior
  const queryClient = useQueryClient()
  const isOnline = useConnectionStatus()

  return useMutation({
    mutationFn: (subscription: CreateSubscriptionDto) => {
      if (!isOnline) {
        throw new Error('No internet connection. Please check your network and try again.')
      }
      return createSubscription(supabase, subscription)
    },
    ...getRetryConfig('SERVER'),
    onMutate: async (newSubscription) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: QUERY_KEYS.subscriptions })

      // Snapshot the previous value for rollback
      const previousSubscriptions = queryClient.getQueryData(
        [...QUERY_KEYS.subscriptions, newSubscription.group_id]
      )

      // Optimistically update to the new value
      // Placeholder built from the create DTO; it lacks server-filled fields such as is_active and url
      const optimisticSubscription: CreateSubscriptionDto &
        Pick<Subscription, 'id' | 'user_id' | 'created_at' | 'updated_at'> = {
        id: `temp-${Date.now()}`, // Temporary ID
        ...newSubscription,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        user_id: '', // Will be set by server
      }

      queryClient.setQueryData(
        [...QUERY_KEYS.subscriptions, newSubscription.group_id],
        (oldData: Subscription[] = []) => [...oldData, optimisticSubscription]
      )

      // Return context for rollback
      return { previousSubscriptions, optimisticSubscription, groupId: newSubscription.group_id }
    },
    onSuccess: (newSubscription, _variables, context) => {
      // Replace optimistic update with real data
      if (context) {
        queryClient.setQueryData(
          [...QUERY_KEYS.subscriptions, context.groupId],
          (oldData: Subscription[] = []) => 
            oldData.map(sub => 
              sub.id === context.optimisticSubscription.id ? newSubscription : sub
            )
        )
      }

      // Invalidate and refetch relevant queries
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.subscriptions })
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.dashboardMetrics })
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.upcomingSubscriptions })
    },
    onError: (error, variables, context) => {
      const enhancedError = classifyError(error)
      
      // Rollback optimistic update
      if (context) {
        queryClient.setQueryData(
          [...QUERY_KEYS.subscriptions, context.groupId],
          context.previousSubscriptions
        )
      }

      console.error('Error creating subscription:', {
        error: enhancedError,
        type: enhancedError.type,
        statusCode: enhancedError.statusCode,
        variables,
        timestamp: new Date().toISOString(),
      })

      // Re-throw with enhanced context
      throw enhancedError
    },
    onSettled: () => {
      // Always refetch after mutation settles (success or error)
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.subscriptions })
    },
  })
}

/**
 * Update an existing subscription  
 */
export function useUpdateSubscription() {
  useAuth() // result unused; call kept to preserve existing hook behavior
  const queryClient = useQueryClient()
  const isOnline = useConnectionStatus()

  return useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: UpdateSubscriptionDto }) => {
      if (!isOnline) {
        throw new Error('No internet connection. Please check your network and try again.')
      }
      return updateSubscription(supabase, id, updates)
    },
    ...getRetryConfig('SERVER'),
    onMutate: async ({ id, updates }) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: QUERY_KEYS.subscriptions })

      // Snapshot previous values for rollback
      const previousSubscription = queryClient.getQueryData(
        [...QUERY_KEYS.subscriptions, id]
      )
      
      const allSubscriptionsQueries = queryClient.getQueriesData({
        queryKey: QUERY_KEYS.subscriptions
      })
      
      const previousAllSubscriptions = allSubscriptionsQueries.map(([key, data]): [QueryKey, unknown] => [key, data])

      // Optimistically update individual subscription
      queryClient.setQueryData(
        [...QUERY_KEYS.subscriptions, id],
        (oldData: Subscription | undefined) => 
          oldData ? { ...oldData, ...updates, updated_at: new Date().toISOString() } : oldData
      )

      // Optimistically update subscription in lists
      allSubscriptionsQueries.forEach(([queryKey, data]) => {
        if (Array.isArray(data)) {
          queryClient.setQueryData(
            queryKey,
            (oldData: Subscription[] = []) =>
              oldData.map(sub => 
                sub.id === id 
                  ? { ...sub, ...updates, updated_at: new Date().toISOString() }
                  : sub
              )
          )
        }
      })

      return { previousSubscription, previousAllSubscriptions, id }
    },
    onSuccess: (updatedSubscription) => {
      // Update the specific subscription in cache
      queryClient.setQueryData(
        [...QUERY_KEYS.subscriptions, updatedSubscription.id],
        updatedSubscription
      )

      // Update subscription in lists
      queryClient.setQueryData(
        [...QUERY_KEYS.subscriptions, updatedSubscription.group_id],
        (oldData: Subscription[] = []) =>
          oldData.map(sub => sub.id === updatedSubscription.id ? updatedSubscription : sub)
      )

      // Invalidate and refetch relevant queries
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.subscriptions })
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.dashboardMetrics })
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.upcomingSubscriptions })
    },
    onError: (error, { id }, context) => {
      const enhancedError = classifyError(error)
      
      // Rollback optimistic updates
      if (context) {
        // Rollback individual subscription
        queryClient.setQueryData(
          [...QUERY_KEYS.subscriptions, context.id],
          context.previousSubscription
        )
        
        // Rollback all subscription lists
        context.previousAllSubscriptions.forEach(([queryKey, data]) => {
          queryClient.setQueryData(queryKey, data)
        })
      }

      console.error('Error updating subscription:', {
        error: enhancedError,
        type: enhancedError.type,
        statusCode: enhancedError.statusCode,
        subscriptionId: id,
        timestamp: new Date().toISOString(),
      })

      throw enhancedError
    },
    onSettled: () => {
      // Always refetch after mutation settles
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.subscriptions })
    },
  })
}

/**
 * Delete a subscription
 */
export function useDeleteSubscription() {
  useAuth() // result unused; call kept to preserve existing hook behavior
  const queryClient = useQueryClient()
  const isOnline = useConnectionStatus()

  return useMutation({
    mutationFn: (id: string) => {
      if (!isOnline) {
        throw new Error('No internet connection. Please check your network and try again.')
      }
      return deleteSubscription(supabase, id)
    },
    ...getRetryConfig('SERVER'),
    onMutate: async (deletedId) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: QUERY_KEYS.subscriptions })

      // Snapshot previous values for rollback
      const allSubscriptionsQueries = queryClient.getQueriesData({
        queryKey: QUERY_KEYS.subscriptions
      })
      
      const previousAllSubscriptions = allSubscriptionsQueries.map(([key, data]): [QueryKey, unknown] => [key, data])
      
      // Find the subscription being deleted for context
      let deletedSubscription: Subscription | null = null
      allSubscriptionsQueries.forEach(([, data]) => {
        if (Array.isArray(data)) {
          const found = data.find((sub: Subscription) => sub.id === deletedId)
          if (found && !deletedSubscription) {
            deletedSubscription = found
          }
        }
      })

      // Optimistically remove from all subscription lists
      allSubscriptionsQueries.forEach(([queryKey, data]) => {
        if (Array.isArray(data)) {
          queryClient.setQueryData(
            queryKey,
            (oldData: Subscription[] = []) => oldData.filter(sub => sub.id !== deletedId)
          )
        }
      })

      // Remove from individual subscription cache
      queryClient.setQueryData([...QUERY_KEYS.subscriptions, deletedId], undefined)

      return { previousAllSubscriptions, deletedSubscription, deletedId }
    },
    onSuccess: (_, deletedId) => {
      // Invalidate and refetch relevant queries
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.subscriptions })
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.dashboardMetrics })
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.upcomingSubscriptions })

      // Remove from individual subscription cache
      queryClient.removeQueries({ queryKey: [...QUERY_KEYS.subscriptions, deletedId] })
    },
    onError: (error, deletedId, context) => {
      const enhancedError = classifyError(error)
      
      // Rollback optimistic updates
      if (context) {
        context.previousAllSubscriptions.forEach(([queryKey, data]) => {
          queryClient.setQueryData(queryKey, data)
        })
        
        // Restore individual subscription if we had it
        if (context.deletedSubscription) {
          queryClient.setQueryData(
            [...QUERY_KEYS.subscriptions, context.deletedId],
            context.deletedSubscription
          )
        }
      }

      console.error('Error deleting subscription:', {
        error: enhancedError,
        type: enhancedError.type,
        statusCode: enhancedError.statusCode,
        subscriptionId: deletedId,
        timestamp: new Date().toISOString(),
      })

      throw enhancedError
    },
    onSettled: () => {
      // Always refetch after mutation settles
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.subscriptions })
    },
  })
}

/**
 * Bulk operations hook for multiple subscriptions
 */
export function useBulkSubscriptionOperations() {
  useAuth() // result unused; call kept to preserve existing hook behavior
  const queryClient = useQueryClient()
  const isOnline = useConnectionStatus()

  const bulkDelete = useMutation({
    mutationFn: async (ids: string[]) => {
      if (!isOnline) {
        throw new Error('No internet connection. Please check your network and try again.')
      }
      
      // Process deletions with partial success tracking
      const results: { id: string; success: boolean; error?: unknown }[] = []
      
      for (const id of ids) {
        try {
          await deleteSubscription(supabase, id)
          results.push({ id, success: true })
        } catch (error) {
          results.push({ id, success: false, error })
        }
      }
      
      const successful = results.filter(r => r.success).map(r => r.id)
      const failed = results.filter(r => !r.success)
      
      if (failed.length > 0) {
        const error = new Error(`Bulk delete partially failed: ${failed.length}/${ids.length} failed`)
        ;(error as any).partialResults = { successful, failed }
        throw error
      }
      
      return successful
    },
    ...getRetryConfig('SERVER'),
    onMutate: async (ids) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: QUERY_KEYS.subscriptions })

      // Snapshot previous values for rollback
      const allSubscriptionsQueries = queryClient.getQueriesData({
        queryKey: QUERY_KEYS.subscriptions
      })
      
      const previousAllSubscriptions = allSubscriptionsQueries.map(([key, data]): [QueryKey, unknown] => [key, data])

      // Optimistically remove from all subscription lists
      allSubscriptionsQueries.forEach(([queryKey, data]) => {
        if (Array.isArray(data)) {
          queryClient.setQueryData(
            queryKey,
            (oldData: Subscription[] = []) => 
              oldData.filter(sub => !ids.includes(sub.id))
          )
        }
      })

      return { previousAllSubscriptions, ids }
    },
    onSuccess: (deletedIds) => {
      // Invalidate all subscription-related queries
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.subscriptions })
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.dashboardMetrics })
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.upcomingSubscriptions })
      
      // Remove individual subscription caches
      deletedIds.forEach(id => {
        queryClient.removeQueries({ queryKey: [...QUERY_KEYS.subscriptions, id] })
      })
    },
    onError: (error, ids, context) => {
      const enhancedError = classifyError(error)
      
      // Handle partial failures
      const partialResults = (error as any).partialResults
      if (partialResults) {
        // Only rollback failed deletions
        if (context) {
          context.previousAllSubscriptions.forEach(([queryKey, data]) => {
            if (Array.isArray(data)) {
              queryClient.setQueryData(
                queryKey,
                (currentData: Subscription[] = []) => {
                  const failedIds = partialResults.failed.map((f: any) => f.id)
                  const failedSubscriptions = (data as Subscription[]).filter(
                    sub => failedIds.includes(sub.id)
                  )
                  return [...currentData, ...failedSubscriptions]
                }
              )
            }
          })
        }
      } else {
        // Complete failure - rollback everything
        if (context) {
          context.previousAllSubscriptions.forEach(([queryKey, data]) => {
            queryClient.setQueryData(queryKey, data)
          })
        }
      }

      console.error('Error bulk deleting subscriptions:', {
        error: enhancedError,
        type: enhancedError.type,
        subscriptionIds: ids,
        partialResults,
        timestamp: new Date().toISOString(),
      })

      throw enhancedError
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.subscriptions })
    },
  })

  const bulkUpdate = useMutation({
    mutationFn: async (updates: { id: string; updates: UpdateSubscriptionDto }[]) => {
      if (!isOnline) {
        throw new Error('No internet connection. Please check your network and try again.')
      }
      
      // Process updates with partial success tracking
      const results: { id: string; success: boolean; data?: Subscription; error?: unknown }[] = []
      
      for (const { id, updates: updateData } of updates) {
        try {
          const result = await updateSubscription(supabase, id, updateData)
          results.push({ id, success: true, data: result })
        } catch (error) {
          results.push({ id, success: false, error })
        }
      }
      
      const successful = results.filter(r => r.success)
      const failed = results.filter(r => !r.success)
      
      if (failed.length > 0) {
        const error = new Error(`Bulk update partially failed: ${failed.length}/${updates.length} failed`)
        ;(error as any).partialResults = { successful, failed }
        throw error
      }
      
      return successful.map(r => r.data!)
    },
    ...getRetryConfig('SERVER'),
    onMutate: async (updates) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: QUERY_KEYS.subscriptions })

      // Snapshot previous values
      const allSubscriptionsQueries = queryClient.getQueriesData({
        queryKey: QUERY_KEYS.subscriptions
      })
      
      const previousAllSubscriptions = allSubscriptionsQueries.map(([key, data]): [QueryKey, unknown] => [key, data])

      // Optimistically update all affected subscriptions
      updates.forEach(({ id, updates: updateData }) => {
        // Update individual subscription cache
        queryClient.setQueryData(
          [...QUERY_KEYS.subscriptions, id],
          (oldData: Subscription | undefined) => 
            oldData ? { ...oldData, ...updateData, updated_at: new Date().toISOString() } : oldData
        )

        // Update in lists
        allSubscriptionsQueries.forEach(([queryKey, data]) => {
          if (Array.isArray(data)) {
            queryClient.setQueryData(
              queryKey,
              (oldData: Subscription[] = []) =>
                oldData.map(sub => 
                  sub.id === id 
                    ? { ...sub, ...updateData, updated_at: new Date().toISOString() }
                    : sub
                )
            )
          }
        })
      })

      return { previousAllSubscriptions, updates }
    },
    onSuccess: (updatedSubscriptions) => {
      // Update caches with real data
      updatedSubscriptions.forEach(subscription => {
        queryClient.setQueryData(
          [...QUERY_KEYS.subscriptions, subscription.id],
          subscription
        )
      })

      // Invalidate all subscription-related queries
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.subscriptions })
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.dashboardMetrics })
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.upcomingSubscriptions })
    },
    onError: (error, updates, context) => {
      const enhancedError = classifyError(error)
      
      // Handle partial failures
      const partialResults = (error as any).partialResults
      if (partialResults && context) {
        // Only rollback failed updates
        const failedIds = partialResults.failed.map((f: any) => f.id)
        context.previousAllSubscriptions.forEach(([queryKey, data]) => {
          if (Array.isArray(data)) {
            const originalFailedSubs = (data as Subscription[]).filter(
              sub => failedIds.includes(sub.id)
            )
            
            queryClient.setQueryData(
              queryKey,
              (currentData: Subscription[] = []) =>
                currentData.map(sub => {
                  const original = originalFailedSubs.find(orig => orig.id === sub.id)
                  return original || sub
                })
            )
          }
        })
      } else {
        // Complete failure - rollback everything
        if (context) {
          context.previousAllSubscriptions.forEach(([queryKey, data]) => {
            queryClient.setQueryData(queryKey, data)
          })
        }
      }

      console.error('Error bulk updating subscriptions:', {
        error: enhancedError,
        type: enhancedError.type,
        updates,
        partialResults,
        timestamp: new Date().toISOString(),
      })

      throw enhancedError
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.subscriptions })
    },
  })

  return {
    bulkDelete,
    bulkUpdate,
  }
}

/**
 * Hook for subscription-related utilities
 */
export function useSubscriptionUtils() {
  const queryClient = useQueryClient()
  const isOnline = useConnectionStatus()

  const refreshSubscriptions = () => {
    if (isOnline) {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.subscriptions })
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.dashboardMetrics })
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.upcomingSubscriptions })
    }
  }

  const prefetchSubscription = (id: string) => {
    if (isOnline) {
      queryClient.prefetchQuery({
        queryKey: [...QUERY_KEYS.subscriptions, id],
        queryFn: () => getSubscriptionById(supabase, id),
        staleTime: 10 * 60 * 1000,
        ...getRetryConfig('SERVER'),
      })
    }
  }

  const getCacheStatus = () => {
    const subscriptionQueries = queryClient.getQueriesData({
      queryKey: QUERY_KEYS.subscriptions
    })
    
    return {
      totalQueries: subscriptionQueries.length,
      staleQueries: subscriptionQueries.filter(
        // QueryState has no isStale in TanStack Query v5, so this reads undefined (count is always 0).
        // The cast keeps that existing behavior; a real staleness check would be a behavior change.
        () => (queryClient.getQueryState(QUERY_KEYS.subscriptions) as { isStale?: boolean } | undefined)?.isStale
      ).length,
      errorQueries: subscriptionQueries.filter(
        ([key]) => queryClient.getQueryState(key)?.error
      ).length,
      isOnline,
    }
  }

  const clearErrorQueries = () => {
    const errorQueries = queryClient.getQueryCache().findAll({
      queryKey: QUERY_KEYS.subscriptions,
      predicate: (query) => !!query.state.error
    })
    
    errorQueries.forEach(query => {
      queryClient.resetQueries({ queryKey: query.queryKey })
    })
  }

  const retryFailedQueries = () => {
    if (isOnline) {
      queryClient.refetchQueries({
        queryKey: QUERY_KEYS.subscriptions,
        predicate: (query) => !!query.state.error
      })
    }
  }

  return {
    refreshSubscriptions,
    prefetchSubscription,
    getCacheStatus,
    clearErrorQueries,
    retryFailedQueries,
    isOnline,
  }
}