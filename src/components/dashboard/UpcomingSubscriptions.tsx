import { Badge } from '@/components/ui'
import { cn, formatBillingCycle, formatCurrency, getSubscriptionUrgency } from '@/utils'
import { CalendarClock, Users } from 'lucide-react'
import type { Subscription } from '@/types'

export interface UpcomingSubscriptionsProps {
  subscriptions: Subscription[]
  isLoading?: boolean
  error?: string
  onViewAll?: () => void
  onEditSubscription?: (subscription: Subscription) => void
  onMarkAsPaid?: (subscription: Subscription) => void
  showActions?: boolean
  limit?: number
}

export function UpcomingSubscriptions({
  subscriptions,
  isLoading = false,
  error,
  onViewAll,
  onEditSubscription,
  onMarkAsPaid,
  showActions = true,
  limit,
}: UpcomingSubscriptionsProps) {
  const displayedSubscriptions = limit ? subscriptions.slice(0, limit) : subscriptions
  const hasMore = limit && subscriptions.length > limit

  if (isLoading) {
    return (
      <section className="panel">
        <div className="panel-header">
          <h2 className="panel-title">Upcoming renewals</h2>
        </div>
        <ul className="divide-y divide-slate-100">
          {[...Array(3)].map((_, i) => (
            <UpcomingSubscriptionSkeleton key={i} />
          ))}
        </ul>
      </section>
    )
  }

  if (error) {
    return (
      <section className="panel">
        <div className="panel-header">
          <h2 className="panel-title">Upcoming renewals</h2>
        </div>
        <div className="px-5 py-10 text-center">
          <div className="text-sm font-medium text-red-600">Failed to load upcoming subscriptions</div>
          <div className="mt-1 text-xs text-slate-500">{error}</div>
        </div>
      </section>
    )
  }

  return (
    <section className="panel">
      <div className="panel-header">
        <div className="flex items-baseline gap-2">
          <h2 className="panel-title">Upcoming renewals</h2>
          {subscriptions.length > 0 && (
            <span className="text-xs tabular-nums text-slate-500">{subscriptions.length}</span>
          )}
        </div>
        {onViewAll && subscriptions.length > 0 && (
          <button onClick={onViewAll} className="link-action">
            View All
          </button>
        )}
      </div>
      {displayedSubscriptions.length > 0 ? (
        <>
          <ul className="divide-y divide-slate-100">
            {displayedSubscriptions.map((subscription) => (
              <UpcomingSubscriptionCard
                key={subscription.id}
                subscription={subscription}
                onEdit={onEditSubscription}
                onMarkAsPaid={onMarkAsPaid}
                showActions={showActions}
              />
            ))}
          </ul>
          {hasMore && (
            <div className="border-t border-slate-100 px-5 py-3 text-center">
              <button onClick={onViewAll} className="link-action">
                View {subscriptions.length - limit!} more subscriptions
              </button>
            </div>
          )}
        </>
      ) : (
        <EmptyUpcomingSubscriptions />
      )}
    </section>
  )
}

interface UpcomingSubscriptionCardProps {
  subscription: Subscription
  onEdit?: (subscription: Subscription) => void
  onMarkAsPaid?: (subscription: Subscription) => void
  showActions?: boolean
}

/** Calendar-leaf date chip: the renewal date is the most important fact in each row. */
function RenewalDateChip({ date, urgency }: { date: Date; urgency: string }) {
  const isOverdue = urgency === 'overdue'
  const isSoon = urgency === 'urgent' || urgency === 'warning'

  return (
    <div
      className={cn(
        'flex h-11 w-11 flex-shrink-0 flex-col items-center justify-center rounded-lg border bg-white leading-none',
        isOverdue && 'border-red-200 bg-red-50',
        isSoon && 'border-amber-200 bg-amber-50',
        !isOverdue && !isSoon && 'border-slate-200'
      )}
      aria-hidden="true"
    >
      <span
        className={cn(
          'text-2xs font-medium',
          isOverdue ? 'text-red-700' : isSoon ? 'text-amber-700' : 'text-slate-500'
        )}
      >
        {date.toLocaleDateString('en-US', { month: 'short' })}
      </span>
      <span className="mt-0.5 text-[15px] font-semibold tabular-nums text-slate-900">
        {date.getDate()}
      </span>
    </div>
  )
}

function UpcomingSubscriptionCard({
  subscription,
  onEdit,
  onMarkAsPaid,
  showActions = true,
}: UpcomingSubscriptionCardProps) {
  const urgency = getSubscriptionUrgency(subscription.next_billing_date)
  const billingDate = new Date(subscription.next_billing_date)
  const daysUntilDue = Math.ceil(
    (billingDate.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
  )

  const dueLabel =
    daysUntilDue < 0 ? `${Math.abs(daysUntilDue)}d overdue` :
    daysUntilDue === 0 ? 'Due today' :
    daysUntilDue === 1 ? 'Due tomorrow' :
    `Due in ${daysUntilDue}d`

  const isFlagged = urgency !== 'normal'

  return (
    <li className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-slate-50/60 sm:gap-4">
      <RenewalDateChip date={billingDate} urgency={urgency} />

      {/* Subscription Details */}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="truncate text-sm font-medium text-slate-900">{subscription.name}</span>
          {subscription.group_id && (
            <Badge variant="group" className="hidden sm:inline-flex">
              <Users />
              Group
            </Badge>
          )}
        </div>
        <div className="mt-0.5 flex items-center gap-2 text-[13px]">
          {isFlagged ? (
            <Badge
              variant={urgency === 'overdue' ? 'overdue' : urgency === 'urgent' ? 'urgent' : 'warning'}
              
            >
              {dueLabel}
            </Badge>
          ) : (
            <span className="text-slate-500">{dueLabel}</span>
          )}
          {subscription.description && (
            <span className="hidden truncate text-slate-500 md:inline">{subscription.description}</span>
          )}
        </div>
      </div>

      {/* Cost and Actions */}
      <div className="text-right">
        <div className="text-sm font-medium tabular-nums text-slate-900">{formatCurrency(subscription.cost)}</div>
        <div className="text-xs text-slate-500">{formatBillingCycle(subscription.billing_cycle)}</div>
      </div>

      {showActions && (onMarkAsPaid || onEdit) && (
        <div className="hidden items-center gap-1 sm:flex">
          {onMarkAsPaid && (
            <button
              onClick={() => onMarkAsPaid(subscription)}
              className="h-7 rounded-md border border-slate-200 bg-white px-2 text-xs font-medium text-slate-700 shadow-xs transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              title="Mark as paid"
            >
              Paid
            </button>
          )}
          {onEdit && (
            <button
              onClick={() => onEdit(subscription)}
              className="h-7 rounded-md px-2 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              title="Edit subscription"
            >
              Edit
            </button>
          )}
        </div>
      )}
    </li>
  )
}

function UpcomingSubscriptionSkeleton() {
  return (
    <li className="flex animate-pulse items-center gap-4 px-5 py-3">
      <div className="h-11 w-11 rounded-lg bg-slate-100"></div>
      <div className="flex-1">
        <div className="mb-2 h-3.5 w-32 rounded bg-slate-200/70"></div>
        <div className="h-3 w-20 rounded bg-slate-100"></div>
      </div>
      <div className="text-right">
        <div className="mb-1.5 h-3.5 w-14 rounded bg-slate-200/70"></div>
        <div className="ml-auto h-3 w-10 rounded bg-slate-100"></div>
      </div>
    </li>
  )
}

function EmptyUpcomingSubscriptions() {
  return (
    <div className="px-5 py-12 text-center">
      <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-500">
        <CalendarClock className="h-5 w-5" />
      </div>
      <h3 className="text-sm font-semibold text-slate-900">No upcoming renewals</h3>
      <p className="mt-1 text-sm text-slate-500">
        Add your first subscription to see upcoming renewals here.
      </p>
    </div>
  )
}
