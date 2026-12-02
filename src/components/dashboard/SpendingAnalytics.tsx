import { useMemo } from 'react'
import { cn, formatCurrency } from '@/utils'
import { ArrowDownRight, ArrowUpRight, BarChart3, Lightbulb } from 'lucide-react'
import type { DashboardMetrics } from '@/types'

export interface SpendingAnalyticsProps {
  metrics: DashboardMetrics
  isLoading?: boolean
  error?: string
  showTrends?: boolean
  className?: string
}

// Two-series palette (validated for CVD separation): personal = blue-600, group = blue-400.
const SERIES = {
  personal: 'bg-blue-600',
  group: 'bg-blue-400',
} as const

export function SpendingAnalytics({
  metrics,
  isLoading = false,
  error,
  showTrends = true,
  className,
}: SpendingAnalyticsProps) {
  const analytics = useMemo(() => {
    const totalMonthly = metrics.personalMonthly + metrics.groupMonthly
    const totalYearly = metrics.personalYearly + metrics.groupYearly

    const personalPercentage = totalMonthly > 0 ? (metrics.personalMonthly / totalMonthly) * 100 : 0
    const groupPercentage = totalMonthly > 0 ? (metrics.groupMonthly / totalMonthly) * 100 : 0

    const averagePerSubscription = metrics.activeSubscriptions > 0
      ? totalMonthly / metrics.activeSubscriptions
      : 0

    // Calculate trend (mock data - in real app this would come from historical data)
    const monthlyTrend = {
      personal: { value: 5.2, isPositive: false }, // 5.2% decrease
      group: { value: 12.8, isPositive: true }, // 12.8% increase
      total: { value: 3.1, isPositive: true }, // 3.1% increase
    }

    return {
      totalMonthly,
      totalYearly,
      personalPercentage,
      groupPercentage,
      averagePerSubscription,
      monthlyTrend,
    }
  }, [metrics])

  const header = (
    <div className="panel-header">
      <h2 className="panel-title">Spending analytics</h2>
    </div>
  )

  if (isLoading) {
    return (
      <section className={cn('panel', className)}>
        {header}
        <div className="p-5">
          <SpendingAnalyticsSkeleton />
        </div>
      </section>
    )
  }

  if (error) {
    return (
      <section className={cn('panel', className)}>
        {header}
        <div className="px-5 py-10 text-center">
          <div className="text-sm font-medium text-red-600">Failed to load analytics</div>
          <div className="mt-1 text-xs text-slate-500">{error}</div>
        </div>
      </section>
    )
  }

  if (analytics.totalMonthly === 0) {
    return (
      <section className={cn('panel', className)}>
        {header}
        <EmptyAnalytics />
      </section>
    )
  }

  return (
    <section className={cn('panel', className)}>
      {header}
      <div className="space-y-6 p-5">
        {/* Spending Breakdown */}
        <div>
          <div className="mb-3 flex items-baseline justify-between gap-4">
            <h3 className="text-[13px] font-medium text-slate-700">Monthly spending breakdown</h3>
            <span className="text-sm font-semibold tabular-nums text-slate-900">{formatCurrency(analytics.totalMonthly)}</span>
          </div>

          {/* Personal vs Group: stacked bar with a 2px surface gap between segments */}
          <div
            className="flex h-2.5 w-full gap-0.5 overflow-hidden rounded-full bg-slate-100"
            role="img"
            aria-label={`Personal ${analytics.personalPercentage.toFixed(1)}%, group ${analytics.groupPercentage.toFixed(1)}%`}
          >
            {analytics.personalPercentage > 0 && (
              <div
                className={cn('h-full rounded-full transition-all duration-500', SERIES.personal)}
                style={{ width: `${analytics.personalPercentage}%` }}
              />
            )}
            {analytics.groupPercentage > 0 && (
              <div
                className={cn('h-full rounded-full transition-all duration-500', SERIES.group)}
                style={{ width: `${analytics.groupPercentage}%` }}
              />
            )}
          </div>

          {/* Legend (always shown, with values, so identity never relies on colour alone) */}
          <dl className="mt-3 grid grid-cols-1 gap-2 text-[13px] sm:grid-cols-2">
            <div className="flex items-center gap-2">
              <span className={cn('h-2.5 w-2.5 flex-shrink-0 rounded-sm', SERIES.personal)} aria-hidden="true" />
              <dt className="text-slate-600">Personal</dt>
              <dd className="ml-auto tabular-nums text-slate-900 sm:ml-1">
                {formatCurrency(metrics.personalMonthly)}
                <span className="ml-1 text-slate-500">({analytics.personalPercentage.toFixed(1)}%)</span>
              </dd>
            </div>
            <div className="flex items-center gap-2 sm:justify-end">
              <span className={cn('h-2.5 w-2.5 flex-shrink-0 rounded-sm', SERIES.group)} aria-hidden="true" />
              <dt className="text-slate-600">Group</dt>
              <dd className="ml-auto tabular-nums text-slate-900 sm:ml-1">
                {formatCurrency(metrics.groupMonthly)}
                <span className="ml-1 text-slate-500">({analytics.groupPercentage.toFixed(1)}%)</span>
              </dd>
            </div>
          </dl>
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-1 divide-y divide-slate-100 rounded-lg border border-slate-200 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="p-4">
            <div className="text-xs font-medium text-slate-500">Average per subscription</div>
            <div className="mt-1 text-lg font-semibold tabular-nums text-slate-900">{formatCurrency(analytics.averagePerSubscription)}</div>
            <div className="mt-0.5 text-xs text-slate-500">
              Based on {metrics.activeSubscriptions} active subscription{metrics.activeSubscriptions !== 1 ? 's' : ''}
            </div>
          </div>

          <div className="p-4">
            <div className="text-xs font-medium text-slate-500">Annual projection</div>
            <div className="mt-1 text-lg font-semibold tabular-nums text-slate-900">{formatCurrency(analytics.totalYearly)}</div>
            <div className="mt-0.5 text-xs text-slate-500">
              Based on current subscriptions
            </div>
          </div>

          <div className="p-4">
            <div className="text-xs font-medium text-slate-500">Monthly budget impact</div>
            <div className="mt-1 text-lg font-semibold tabular-nums text-slate-900">{formatCurrency(analytics.totalMonthly)}</div>
            <div className="mt-0.5 text-xs tabular-nums text-slate-500">
              {((analytics.totalMonthly / 3000) * 100).toFixed(1)}% of $3,000 budget
            </div>
          </div>
        </div>

        {/* Spending Trends */}
        {showTrends && (
          <div>
            <h3 className="mb-2 text-[13px] font-medium text-slate-700">Monthly trends</h3>
            <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
              <TrendItem
                label="Personal Spending"
                current={formatCurrency(metrics.personalMonthly)}
                trend={analytics.monthlyTrend.personal}
                color="blue"
              />
              <TrendItem
                label="Group Spending"
                current={formatCurrency(metrics.groupMonthly)}
                trend={analytics.monthlyTrend.group}
                color="purple"
              />
              <TrendItem
                label="Total Spending"
                current={formatCurrency(analytics.totalMonthly)}
                trend={analytics.monthlyTrend.total}
                color="gray"
                isTotal
              />
            </div>
          </div>
        )}

        {/* Insights */}
        <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
          <h4 className="flex items-center gap-2 text-[13px] font-medium text-slate-900">
            <Lightbulb className="h-4 w-4 text-blue-600" />
            Insights
          </h4>
          <ul className="mt-2 space-y-1.5 text-[13px] text-slate-600">
            {analytics.personalPercentage > 70 && (
              <InsightLine>Most of your spending is personal - consider sharing costs with groups</InsightLine>
            )}
            {analytics.groupPercentage > 50 && (
              <InsightLine>You're saving money through group subscriptions!</InsightLine>
            )}
            {analytics.averagePerSubscription > 20 && (
              <InsightLine>Your average subscription cost is high - review for potential savings</InsightLine>
            )}
            {metrics.activeSubscriptions > 10 && (
              <InsightLine>You have many active subscriptions - consider consolidating similar services</InsightLine>
            )}
            {analytics.totalMonthly < 50 && (
              <InsightLine>Great job keeping subscription costs low!</InsightLine>
            )}
          </ul>
        </div>
      </div>
    </section>
  )
}

function InsightLine({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex gap-2">
      <span className="mt-[7px] h-1 w-1 flex-shrink-0 rounded-full bg-slate-400" aria-hidden="true" />
      <span>{children}</span>
    </li>
  )
}

interface TrendItemProps {
  label: string
  current: string
  trend: { value: number; isPositive: boolean }
  color: 'blue' | 'purple' | 'gray'
  isTotal?: boolean
}

function TrendItem({ label, current, trend, color, isTotal = false }: TrendItemProps) {
  const swatch = {
    blue: SERIES.personal,
    purple: SERIES.group,
    gray: 'bg-slate-400',
  }

  return (
    <div className={cn(
      'flex items-center justify-between gap-3 px-4 py-2.5',
      isTotal && 'bg-slate-50/70'
    )}>
      <div className="flex min-w-0 items-center gap-2.5">
        <span className={cn('h-2.5 w-2.5 flex-shrink-0 rounded-sm', swatch[color])} aria-hidden="true" />
        <span className={cn('truncate text-[13px]', isTotal ? 'font-medium text-slate-900' : 'text-slate-600')}>{label}</span>
      </div>
      <div className="flex flex-shrink-0 items-center gap-3">
        <span className="text-[13px] font-medium tabular-nums text-slate-900">{current}</span>
        <span className={cn(
          'inline-flex items-center justify-end gap-0.5 text-xs font-medium tabular-nums sm:w-[132px]',
          trend.isPositive
            ? 'text-red-700'  // Increase in spending is bad (red)
            : 'text-emerald-700' // Decrease in spending is good (green)
        )}>
          {trend.isPositive ? (
            <ArrowUpRight className="h-3.5 w-3.5" aria-label="Increase" />
          ) : (
            <ArrowDownRight className="h-3.5 w-3.5" aria-label="Decrease" />
          )}
          {trend.value}%<span className="hidden sm:inline">&nbsp;vs last month</span>
        </span>
      </div>
    </div>
  )
}

function SpendingAnalyticsSkeleton() {
  return (
    <div className="animate-pulse space-y-6">
      <div>
        <div className="mb-3 flex justify-between">
          <div className="h-3.5 w-40 rounded bg-slate-200/70"></div>
          <div className="h-3.5 w-16 rounded bg-slate-200/70"></div>
        </div>
        <div className="h-2.5 w-full rounded-full bg-slate-100"></div>
      </div>
      <div className="grid grid-cols-3 gap-4">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="rounded-lg border border-slate-100 p-4">
            <div className="mb-2 h-3 w-20 rounded bg-slate-200/70"></div>
            <div className="mb-1 h-5 w-16 rounded bg-slate-200/70"></div>
            <div className="h-2.5 w-24 rounded bg-slate-100"></div>
          </div>
        ))}
      </div>
    </div>
  )
}

function EmptyAnalytics() {
  return (
    <div className="px-5 py-12 text-center">
      <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-500">
        <BarChart3 className="h-5 w-5" />
      </div>
      <h3 className="text-sm font-semibold text-slate-900">No spending data yet</h3>
      <p className="mt-1 text-sm text-slate-500">
        Add some subscriptions to see your spending analytics here.
      </p>
    </div>
  )
}
