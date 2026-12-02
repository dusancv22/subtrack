import { useState } from 'react'
import { cn, formatCurrency, getRelativeTime } from '@/utils'
import { Badge } from '@/components/ui'
import { Plus, Edit3, RotateCcw, Users, Handshake, Mail, Clock, Bell, ChevronDown, ExternalLink, History } from 'lucide-react'

export interface ActivityItem {
  id: string
  type: 'subscription_added' | 'subscription_updated' | 'subscription_renewed' | 'group_created' | 'group_joined' | 'member_invited' | 'payment_reminder' | 'system_notification'
  title: string
  description?: string
  timestamp: string
  metadata?: {
    subscriptionName?: string
    groupName?: string
    amount?: number
    currency?: string
    memberEmail?: string
    [key: string]: any
  }
  isRead?: boolean
  priority?: 'low' | 'medium' | 'high'
}

export interface ActivityFeedProps {
  activities: ActivityItem[]
  isLoading?: boolean
  error?: string
  showReadStatus?: boolean
  onMarkAsRead?: (activityId: string) => void
  onMarkAllAsRead?: () => void
  onViewDetails?: (activity: ActivityItem) => void
  maxItems?: number
  className?: string
}

const activityIconComponents = {
  subscription_added: Plus,
  subscription_updated: Edit3,
  subscription_renewed: RotateCcw,
  group_created: Users,
  group_joined: Handshake,
  member_invited: Mail,
  payment_reminder: Clock,
  system_notification: Bell,
}

// Neutral tiles for every activity type; reminders get amber because they are time-sensitive.
const activityColors = {
  subscription_added: 'text-slate-600 bg-slate-100',
  subscription_updated: 'text-slate-600 bg-slate-100',
  subscription_renewed: 'text-slate-600 bg-slate-100',
  group_created: 'text-slate-600 bg-slate-100',
  group_joined: 'text-slate-600 bg-slate-100',
  member_invited: 'text-slate-600 bg-slate-100',
  payment_reminder: 'text-amber-700 bg-amber-50',
  system_notification: 'text-slate-600 bg-slate-100',
}

export function ActivityFeed({
  activities,
  isLoading = false,
  error,
  showReadStatus = true,
  onMarkAsRead,
  onMarkAllAsRead,
  onViewDetails,
  maxItems = 10,
  className,
}: ActivityFeedProps) {
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set())

  const displayedActivities = activities.slice(0, maxItems)
  const unreadCount = activities.filter(a => !a.isRead).length

  const toggleExpanded = (activityId: string) => {
    setExpandedItems(prev => {
      const newSet = new Set(prev)
      if (newSet.has(activityId)) {
        newSet.delete(activityId)
      } else {
        newSet.add(activityId)
      }
      return newSet
    })
  }

  const plainHeader = (
    <div className="panel-header">
      <h2 className="panel-title">Recent activity</h2>
    </div>
  )

  if (isLoading) {
    return (
      <section className={cn('panel', className)}>
        {plainHeader}
        <div className="p-5">
          <ActivityFeedSkeleton />
        </div>
      </section>
    )
  }

  if (error) {
    return (
      <section className={cn('panel', className)}>
        {plainHeader}
        <div className="px-5 py-10 text-center">
          <div className="text-sm font-medium text-red-600">Failed to load activity</div>
          <div className="mt-1 text-xs text-slate-500">{error}</div>
        </div>
      </section>
    )
  }

  if (activities.length === 0) {
    return (
      <section className={cn('panel', className)}>
        {plainHeader}
        <EmptyActivityFeed />
      </section>
    )
  }

  return (
    <section className={cn('panel', className)}>
      <div className="panel-header">
        <div className="flex items-center gap-2">
          <h2 className="panel-title">Recent activity</h2>
          {showReadStatus && unreadCount > 0 && (
            <Badge variant="default">
              {unreadCount} new
            </Badge>
          )}
        </div>
        {showReadStatus && unreadCount > 0 && onMarkAllAsRead && (
          <button onClick={onMarkAllAsRead} className="link-action">
            Mark all as read
          </button>
        )}
      </div>
      <ul className="divide-y divide-slate-100">
        {displayedActivities.map((activity) => (
          <ActivityItem
            key={activity.id}
            activity={activity}
            isExpanded={expandedItems.has(activity.id)}
            onToggleExpanded={() => toggleExpanded(activity.id)}
            onMarkAsRead={onMarkAsRead}
            onViewDetails={onViewDetails}
            showReadStatus={showReadStatus}
          />
        ))}
      </ul>
      {activities.length > maxItems && (
        <div className="border-t border-slate-100 px-5 py-3 text-center">
          <button className="link-action">
            View {activities.length - maxItems} more activities
          </button>
        </div>
      )}
    </section>
  )
}

interface ActivityItemProps {
  activity: ActivityItem
  isExpanded: boolean
  onToggleExpanded: () => void
  onMarkAsRead?: (activityId: string) => void
  onViewDetails?: (activity: ActivityItem) => void
  showReadStatus: boolean
}

function ActivityItem({
  activity,
  isExpanded,
  onToggleExpanded,
  onMarkAsRead,
  onViewDetails,
  showReadStatus,
}: ActivityItemProps) {
  const hasDetails = activity.description || activity.metadata
  const isUnread = !activity.isRead && showReadStatus

  return (
    <li className="relative px-5 py-3 transition-colors hover:bg-slate-50/60">
      {isUnread && (
        <span className="absolute left-2 top-[22px] h-1.5 w-1.5 rounded-full bg-blue-600" aria-label="Unread" />
      )}
      <div className="flex items-start gap-3">
        {/* Icon */}
        <div className={cn(
          'flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg',
          activityColors[activity.type]
        )}>
          {(() => {
            const Icon = activityIconComponents[activity.type]
            return <Icon className="h-3.5 w-3.5" />
          })()}
        </div>

        {/* Content */}
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <p className={cn(
                'text-sm',
                isUnread ? 'font-medium text-slate-900' : 'text-slate-700'
              )}>
                {activity.title}
              </p>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                <span>{getRelativeTime(activity.timestamp)}</span>
                {activity.metadata?.amount && (
                  <span className="font-medium tabular-nums text-slate-700">
                    {formatCurrency(activity.metadata.amount, activity.metadata.currency)}
                  </span>
                )}
                {activity.priority === 'high' && (
                  <Badge variant="overdue">High Priority</Badge>
                )}
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-shrink-0 items-center gap-0.5">
              {isUnread && onMarkAsRead && (
                <button
                  onClick={() => onMarkAsRead(activity.id)}
                  className="rounded px-1 text-xs font-medium text-blue-600 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  title="Mark as read"
                >
                  Mark read
                </button>
              )}
              {hasDetails && (
                <button
                  onClick={onToggleExpanded}
                  className="rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  title={isExpanded ? 'Collapse' : 'Expand'}
                  aria-expanded={isExpanded}
                >
                  <ChevronDown className={cn('h-4 w-4 transition-transform', isExpanded && 'rotate-180')} />
                </button>
              )}
              {onViewDetails && (
                <button
                  onClick={() => onViewDetails(activity)}
                  className="rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  title="View details"
                >
                  <ExternalLink className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {/* Expanded Details */}
          {isExpanded && hasDetails && (
            <div className="mt-2.5 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2.5">
              {activity.description && (
                <p className="text-[13px] text-slate-600">{activity.description}</p>
              )}
              {activity.metadata && (
                <dl className="mt-1.5 space-y-0.5 text-xs text-slate-500">
                  {activity.metadata.subscriptionName && (
                    <div>Subscription: <span className="font-medium text-slate-700">{activity.metadata.subscriptionName}</span></div>
                  )}
                  {activity.metadata.groupName && (
                    <div>Group: <span className="font-medium text-slate-700">{activity.metadata.groupName}</span></div>
                  )}
                  {activity.metadata.memberEmail && (
                    <div>Member: <span className="font-medium text-slate-700">{activity.metadata.memberEmail}</span></div>
                  )}
                </dl>
              )}
            </div>
          )}
        </div>
      </div>
    </li>
  )
}

function ActivityFeedSkeleton() {
  return (
    <div className="space-y-4">
      {[...Array(5)].map((_, i) => (
        <div key={i} className="flex animate-pulse items-start gap-3">
          <div className="h-7 w-7 rounded-lg bg-slate-100"></div>
          <div className="flex-1">
            <div className="mb-2 h-3.5 w-3/4 rounded bg-slate-200/70"></div>
            <div className="h-3 w-1/2 rounded bg-slate-100"></div>
          </div>
        </div>
      ))}
    </div>
  )
}

function EmptyActivityFeed() {
  return (
    <div className="px-5 py-12 text-center">
      <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-500">
        <History className="h-5 w-5" />
      </div>
      <h3 className="text-sm font-semibold text-slate-900">No recent activity</h3>
      <p className="mt-1 text-sm text-slate-500">
        When you add subscriptions or join groups, activity will appear here.
      </p>
    </div>
  )
}

// Generate mock activity data for development/demo
export function generateMockActivity(): ActivityItem[] {
  const now = new Date()
  
  return [
    {
      id: '1',
      type: 'subscription_added',
      title: 'Added Netflix subscription',
      description: 'New subscription for streaming service',
      timestamp: new Date(now.getTime() - 2 * 60 * 60 * 1000).toISOString(), // 2 hours ago
      metadata: { subscriptionName: 'Netflix', amount: 15.99, currency: 'USD' },
      isRead: false,
      priority: 'medium',
    },
    {
      id: '2',
      type: 'payment_reminder',
      title: 'Spotify payment due tomorrow',
      timestamp: new Date(now.getTime() - 4 * 60 * 60 * 1000).toISOString(), // 4 hours ago
      metadata: { subscriptionName: 'Spotify', amount: 9.99, currency: 'USD' },
      isRead: false,
      priority: 'high',
    },
    {
      id: '3',
      type: 'group_joined',
      title: 'Joined Family Plan group',
      description: 'You were added to the Family Plan group by john@example.com',
      timestamp: new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString(), // 1 day ago
      metadata: { groupName: 'Family Plan' },
      isRead: true,
      priority: 'low',
    },
    {
      id: '4',
      type: 'subscription_renewed',
      title: 'Amazon Prime renewed',
      timestamp: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000).toISOString(), // 2 days ago
      metadata: { subscriptionName: 'Amazon Prime', amount: 139.00, currency: 'USD' },
      isRead: true,
      priority: 'low',
    },
  ]
}