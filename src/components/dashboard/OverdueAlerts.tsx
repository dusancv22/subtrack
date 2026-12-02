import { useState } from 'react'
import { Badge } from '@/components/ui'
import { formatCurrency, getRelativeTime } from '@/utils'
import { AlertTriangle, AlertCircle, ChevronRight, X } from 'lucide-react'
import type { Subscription } from '@/types'

export interface OverdueAlertsProps {
  subscriptions: Subscription[]
  isLoading?: boolean
  error?: string
  onResolve?: (subscription: Subscription) => void
  onViewDetails?: (subscription: Subscription) => void
  onDismiss?: (subscriptionId: string) => void
  showActions?: boolean
  maxDisplay?: number
}

export function OverdueAlerts({
  subscriptions,
  isLoading = false,
  error,
  onResolve,
  onViewDetails,
  onDismiss,
  showActions = true,
  maxDisplay = 5,
}: OverdueAlertsProps) {
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(new Set())

  const visibleSubscriptions = subscriptions.filter(sub => !dismissedIds.has(sub.id))
  const displayedSubscriptions = visibleSubscriptions.slice(0, maxDisplay)
  const hasMore = visibleSubscriptions.length > maxDisplay

  const handleDismiss = (subscriptionId: string) => {
    setDismissedIds(prev => new Set(prev).add(subscriptionId))
    onDismiss?.(subscriptionId)
  }

  if (isLoading || visibleSubscriptions.length === 0) {
    return null
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3">
        <div className="flex items-center gap-3">
          <AlertTriangle className="h-4 w-4 flex-shrink-0 text-red-600" />
          <div>
            <h3 className="text-sm font-medium text-red-900">Failed to load overdue subscriptions</h3>
            <p className="text-xs text-red-700">{error}</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <section className="overflow-hidden rounded-xl border border-red-200 bg-white shadow-xs">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 border-b border-red-100 bg-red-50 px-4 py-3">
        <div className="flex items-start gap-3">
          <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-white text-red-600 ring-1 ring-red-200">
            <AlertCircle className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-red-900">
              {visibleSubscriptions.length} Overdue Subscription{visibleSubscriptions.length !== 1 ? 's' : ''}
            </h3>
            <p className="mt-0.5 text-[13px] text-red-800">
              These subscriptions are past their billing date and need attention.
            </p>
          </div>
        </div>

        {/* Dismiss All Button */}
        <button
          onClick={() => {
            visibleSubscriptions.forEach(sub => handleDismiss(sub.id))
          }}
          className="flex-shrink-0 rounded text-[13px] font-medium text-red-700 transition-colors hover:text-red-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
          title="Dismiss all alerts"
        >
          Dismiss All
        </button>
      </div>

      {/* Overdue Subscriptions List */}
      <ul className="divide-y divide-slate-100">
        {displayedSubscriptions.map((subscription) => (
          <OverdueSubscriptionCard
            key={subscription.id}
            subscription={subscription}
            onResolve={onResolve}
            onViewDetails={onViewDetails}
            onDismiss={handleDismiss}
            showActions={showActions}
          />
        ))}
      </ul>

      {/* Show More */}
      {hasMore && (
        <div className="border-t border-slate-100 px-4 py-2.5 text-center">
          <button
            onClick={() => {
              // This could trigger a modal or navigate to a dedicated overdue page
              onViewDetails?.(visibleSubscriptions[0])
            }}
            className="rounded text-[13px] font-medium text-red-700 hover:text-red-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
          >
            View {visibleSubscriptions.length - maxDisplay} more overdue subscriptions
          </button>
        </div>
      )}
    </section>
  )
}

interface OverdueSubscriptionCardProps {
  subscription: Subscription
  onResolve?: (subscription: Subscription) => void
  onViewDetails?: (subscription: Subscription) => void
  onDismiss?: (subscriptionId: string) => void
  showActions?: boolean
}

function OverdueSubscriptionCard({
  subscription,
  onResolve,
  onViewDetails,
  onDismiss,
  showActions = true,
}: OverdueSubscriptionCardProps) {
  const daysOverdue = Math.abs(Math.ceil(
    (new Date(subscription.next_billing_date).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
  ))

  return (
    <li className="flex items-center justify-between gap-4 px-4 py-3">
      {/* Subscription Info */}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="truncate text-sm font-medium text-slate-900">{subscription.name}</span>
          {subscription.group_id && (
            <Badge variant="group">Group</Badge>
          )}
          <Badge variant="overdue">
            {daysOverdue} day{daysOverdue !== 1 ? 's' : ''} overdue
          </Badge>
        </div>
        <div className="mt-0.5 flex items-center gap-3 text-[13px] text-slate-500">
          <span className="font-medium tabular-nums text-slate-900">{formatCurrency(subscription.cost)}</span>
          <span>{getRelativeTime(subscription.next_billing_date)}</span>
          {subscription.description && (
            <span className="hidden truncate sm:inline">{subscription.description}</span>
          )}
        </div>
      </div>

      {/* Actions */}
      {showActions && (
        <div className="flex flex-shrink-0 items-center gap-1">
          {onResolve && (
            <button
              onClick={() => onResolve(subscription)}
              className="h-7 rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 shadow-xs transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              title="Mark as resolved"
            >
              Resolve
            </button>
          )}
          {onViewDetails && (
            <button
              onClick={() => onViewDetails(subscription)}
              className="inline-flex h-7 items-center gap-0.5 rounded-md px-2 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              title="View details"
            >
              Details
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          )}
          {onDismiss && (
            <button
              onClick={() => onDismiss(subscription.id)}
              className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              title="Dismiss alert"
              aria-label="Dismiss alert"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      )}
    </li>
  )
}

// Compact version for dashboard sidebar or smaller spaces
export function CompactOverdueAlert({
  count,
  onClick,
}: {
  count: number
  onClick?: () => void
}) {
  if (count === 0) return null

  return (
    <div
      className="cursor-pointer rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 transition-colors hover:bg-red-100/70"
      onClick={onClick}
    >
      <div className="flex items-center gap-2.5">
        <AlertCircle className="h-4 w-4 flex-shrink-0 text-red-600" />
        <div className="flex-1">
          <div className="text-sm font-medium text-red-900">
            {count} Overdue Subscription{count !== 1 ? 's' : ''}
          </div>
          <div className="text-xs text-red-700">Click to view details</div>
        </div>
        <ChevronRight className="h-4 w-4 text-red-600" />
      </div>
    </div>
  )
}
