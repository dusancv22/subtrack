import { useQuery } from '@tanstack/react-query'
import { useAuth } from './use-auth'
import { QUERY_KEYS } from '@/constants'
import {
  getDashboardMetrics,
  getUpcomingPayments,
  getOverduePayments,
  getSpendingByCategory,
  getSpendingTrend,
  getSubscriptionStats,
} from '@/services/dashboard'

/**
 * Get comprehensive dashboard metrics
 */
export function useDashboardMetrics() {
  const { supabaseClient, isSignedIn } = useAuth()

  return useQuery({
    queryKey: QUERY_KEYS.dashboardMetrics,
    queryFn: () => getDashboardMetrics(supabaseClient),
    enabled: isSignedIn && !!supabaseClient,
    staleTime: 2 * 60 * 1000, // 2 minutes - dashboard should be relatively fresh
    refetchOnWindowFocus: true, // Refetch when user returns to app
  })
}

/**
 * Get upcoming payments within specified days
 */
export function useUpcomingPayments(days: number = 7) {
  const { supabaseClient, isSignedIn } = useAuth()

  return useQuery({
    queryKey: [...QUERY_KEYS.upcomingSubscriptions, days],
    queryFn: () => getUpcomingPayments(supabaseClient, days),
    enabled: isSignedIn && !!supabaseClient,
    staleTime: 2 * 60 * 1000, // 2 minutes - upcoming payments should be fresh
    refetchOnWindowFocus: true,
  })
}

/**
 * Get overdue payments
 */
export function useOverduePayments() {
  const { supabaseClient, isSignedIn } = useAuth()

  return useQuery({
    queryKey: ['subscriptions', 'overdue'],
    queryFn: () => getOverduePayments(supabaseClient),
    enabled: isSignedIn && !!supabaseClient,
    staleTime: 1 * 60 * 1000, // 1 minute - overdue payments are critical and should be very fresh
    refetchOnWindowFocus: true,
  })
}

/**
 * Get spending breakdown by category
 */
export function useSpendingByCategory(groupId?: string) {
  const { supabaseClient, isSignedIn } = useAuth()

  return useQuery({
    queryKey: ['dashboard', 'spending-by-category', groupId],
    queryFn: () => getSpendingByCategory(supabaseClient, groupId),
    enabled: isSignedIn && !!supabaseClient,
    staleTime: 10 * 60 * 1000, // 10 minutes - category spending is relatively stable
  })
}

/**
 * Get spending trend over time
 */
export function useSpendingTrend(groupId?: string) {
  const { supabaseClient, isSignedIn } = useAuth()

  return useQuery({
    queryKey: ['dashboard', 'spending-trend', groupId],
    queryFn: () => getSpendingTrend(supabaseClient, groupId),
    enabled: isSignedIn && !!supabaseClient,
    staleTime: 15 * 60 * 1000, // 15 minutes - trend data is historical and changes slowly
  })
}

/**
 * Get subscription statistics summary
 */
export function useSubscriptionStats() {
  const { supabaseClient, isSignedIn } = useAuth()

  return useQuery({
    queryKey: ['dashboard', 'subscription-stats'],
    queryFn: () => getSubscriptionStats(supabaseClient),
    enabled: isSignedIn && !!supabaseClient,
    staleTime: 10 * 60 * 1000, // 10 minutes - stats are aggregated and don't change frequently
  })
}

/**
 * Combined hook for dashboard overview data
 */
export function useDashboardOverview() {
  const metrics = useDashboardMetrics()
  const upcomingPayments = useUpcomingPayments(7)
  const overduePayments = useOverduePayments()
  const subscriptionStats = useSubscriptionStats()

  return {
    metrics,
    upcomingPayments,
    overduePayments,
    subscriptionStats,
    isLoading: metrics.isLoading || upcomingPayments.isLoading || overduePayments.isLoading || subscriptionStats.isLoading,
    isError: metrics.isError || upcomingPayments.isError || overduePayments.isError || subscriptionStats.isError,
    error: metrics.error || upcomingPayments.error || overduePayments.error || subscriptionStats.error,
  }
}

/**
 * Hook for analytics dashboard with spending insights
 */
export function useDashboardAnalytics(groupId?: string) {
  const spendingByCategory = useSpendingByCategory(groupId)
  const spendingTrend = useSpendingTrend(groupId)
  const metrics = useDashboardMetrics()

  return {
    spendingByCategory,
    spendingTrend,
    metrics,
    isLoading: spendingByCategory.isLoading || spendingTrend.isLoading || metrics.isLoading,
    isError: spendingByCategory.isError || spendingTrend.isError || metrics.isError,
    error: spendingByCategory.error || spendingTrend.error || metrics.error,
  }
}

/**
 * Hook for real-time dashboard updates
 * This could be extended with websocket connections in the future
 */
export function useRealtimeDashboard() {
  const { supabaseClient, isSignedIn } = useAuth()

  // For now, we'll use shorter stale times for "real-time" feel
  const metrics = useQuery({
    queryKey: QUERY_KEYS.dashboardMetrics,
    queryFn: () => getDashboardMetrics(supabaseClient),
    enabled: isSignedIn && !!supabaseClient,
    staleTime: 30 * 1000, // 30 seconds for "real-time" updates
    refetchInterval: 60 * 1000, // Refetch every minute
    refetchOnWindowFocus: true,
  })

  const upcomingPayments = useQuery({
    queryKey: [...QUERY_KEYS.upcomingSubscriptions, 7],
    queryFn: () => getUpcomingPayments(supabaseClient, 7),
    enabled: isSignedIn && !!supabaseClient,
    staleTime: 30 * 1000,
    refetchInterval: 60 * 1000,
    refetchOnWindowFocus: true,
  })

  return {
    metrics,
    upcomingPayments,
    isLoading: metrics.isLoading || upcomingPayments.isLoading,
    isError: metrics.isError || upcomingPayments.isError,
    error: metrics.error || upcomingPayments.error,
  }
}

/**
 * Hook for dashboard data prefetching
 */
export function useDashboardPrefetch() {
  const { supabaseClient } = useAuth()

  const prefetchDashboardData = () => {
    // These would be called when navigating to dashboard
    // to prefetch data before the components mount
    
    return Promise.all([
      // Prefetch core dashboard metrics
      getDashboardMetrics(supabaseClient),
      // Prefetch upcoming payments
      getUpcomingPayments(supabaseClient, 7),
      // Prefetch subscription stats
      getSubscriptionStats(supabaseClient),
    ])
  }

  return { prefetchDashboardData }
}