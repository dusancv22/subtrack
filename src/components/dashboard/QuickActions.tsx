import { BarChart3, ChevronRight, ListChecks, Plus, UserPlus, Users } from 'lucide-react'
import { cn } from '@/utils'

export interface QuickAction {
  id: string
  label: string
  description?: string
  icon: React.ReactNode
  onClick: () => void
  variant?: 'primary' | 'secondary' | 'success' | 'warning'
  disabled?: boolean
  badge?: string | number
}

export interface QuickActionsProps {
  actions: QuickAction[]
  title?: string
  layout?: 'grid' | 'list'
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

// Only the primary action is tinted; everything else stays neutral.
const iconTiles = {
  primary: 'bg-blue-600 text-white',
  secondary: 'bg-slate-100 text-slate-600',
  success: 'bg-slate-100 text-slate-600',
  warning: 'bg-amber-50 text-amber-700',
}

const rowPadding = {
  sm: 'py-2',
  md: 'py-2.5',
  lg: 'py-3',
}

export function QuickActions({
  actions,
  title = 'Quick actions',
  layout = 'grid',
  size = 'md',
  className,
}: QuickActionsProps) {
  if (actions.length === 0) {
    return null
  }

  return (
    <section className={cn('panel', className)}>
      <div className="panel-header">
        <h2 className="panel-title">{title}</h2>
      </div>
      <div
        className={cn(
          'p-2',
          layout === 'grid' ? 'grid grid-cols-1 gap-0.5 sm:grid-cols-2 lg:grid-cols-1' : 'space-y-0.5'
        )}
      >
        {actions.map((action) => (
          <QuickActionCard
            key={action.id}
            action={action}
            size={size}
          />
        ))}
      </div>
    </section>
  )
}

interface QuickActionCardProps {
  action: QuickAction
  size: 'sm' | 'md' | 'lg'
}

function QuickActionCard({ action, size }: QuickActionCardProps) {
  const variant = action.variant || 'secondary'

  return (
    <button
      onClick={action.onClick}
      disabled={action.disabled}
      className={cn(
        'group flex w-full items-center gap-3 rounded-lg px-3 text-left transition-colors',
        'hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        'disabled:cursor-not-allowed disabled:opacity-50',
        rowPadding[size]
      )}
    >
      {/* Icon */}
      <span
        className={cn(
          'flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg [&_svg]:h-4 [&_svg]:w-4',
          iconTiles[variant]
        )}
      >
        {action.icon}
      </span>

      {/* Content */}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium text-slate-900">
          {action.label}
        </span>
        {action.description && (
          <span className="block truncate text-xs text-slate-500">
            {action.description}
          </span>
        )}
      </span>

      {/* Badge */}
      {action.badge ? (
        <span className="flex h-5 min-w-[20px] items-center justify-center rounded-md border border-red-200 bg-red-50 px-1.5 text-xs font-medium tabular-nums text-red-700">
          {action.badge}
        </span>
      ) : (
        <ChevronRight className="h-4 w-4 flex-shrink-0 text-slate-300 transition-colors group-hover:text-slate-500" />
      )}
    </button>
  )
}

// Pre-built quick actions for common use cases
export function getDefaultQuickActions({
  onAddSubscription,
  onCreateGroup,
  onInviteMember,
  onViewSubscriptions,
  onViewGroups,
  onViewAnalytics,
  overdueCount = 0,
  upcomingCount = 0,
}: {
  onAddSubscription?: () => void
  onCreateGroup?: () => void
  onInviteMember?: () => void
  onViewSubscriptions?: () => void
  onViewGroups?: () => void
  onViewAnalytics?: () => void
  overdueCount?: number
  upcomingCount?: number
}): QuickAction[] {
  const actions: QuickAction[] = []

  if (onAddSubscription) {
    actions.push({
      id: 'add-subscription',
      label: 'Add Subscription',
      description: 'Track a new subscription',
      icon: <Plus />,
      onClick: onAddSubscription,
      variant: 'primary',
    })
  }

  if (onCreateGroup) {
    actions.push({
      id: 'create-group',
      label: 'Create Group',
      description: 'Share subscriptions with others',
      icon: <Users />,
      onClick: onCreateGroup,
      variant: 'success',
    })
  }

  if (onInviteMember) {
    actions.push({
      id: 'invite-member',
      label: 'Invite Member',
      description: 'Add someone to a group',
      icon: <UserPlus />,
      onClick: onInviteMember,
      variant: 'secondary',
    })
  }

  if (onViewSubscriptions) {
    actions.push({
      id: 'view-subscriptions',
      label: 'Manage Subscriptions',
      description: 'View and edit all subscriptions',
      icon: <ListChecks />,
      onClick: onViewSubscriptions,
      variant: 'secondary',
      badge: overdueCount > 0 ? overdueCount : upcomingCount > 5 ? upcomingCount : undefined,
    })
  }

  if (onViewGroups) {
    actions.push({
      id: 'view-groups',
      label: 'Manage Groups',
      description: 'View and manage your groups',
      icon: <Users />,
      onClick: onViewGroups,
      variant: 'secondary',
    })
  }

  if (onViewAnalytics) {
    actions.push({
      id: 'view-analytics',
      label: 'View Analytics',
      description: 'Detailed spending insights',
      icon: <BarChart3 />,
      onClick: onViewAnalytics,
      variant: 'secondary',
    })
  }

  return actions
}

// Compact version for sidebar or mobile
export function CompactQuickActions({
  actions,
  className,
}: {
  actions: QuickAction[]
  className?: string
}) {
  if (actions.length === 0) return null

  return (
    <section className={cn('panel', className)}>
      <div className="border-b border-slate-200 px-4 py-3">
        <h3 className="panel-title">Quick actions</h3>
      </div>
      <div className="p-3">
        <div className="flex flex-wrap gap-2">
          {actions.slice(0, 4).map((action) => (
            <button
              key={action.id}
              onClick={action.onClick}
              disabled={action.disabled}
              className={cn(
                'relative inline-flex h-8 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 shadow-xs transition-colors',
                'hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                'disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:h-3.5 [&_svg]:w-3.5'
              )}
            >
              {action.icon}
              <span className="truncate">{action.label}</span>
              {action.badge && (
                <span className="flex h-4 min-w-[16px] items-center justify-center rounded bg-red-50 px-1 text-2xs font-medium text-red-700">
                  {action.badge}
                </span>
              )}
            </button>
          ))}
        </div>
        {actions.length > 4 && (
          <div className="mt-3 border-t border-slate-100 pt-2 text-center">
            <button className="link-action text-xs">
              View {actions.length - 4} more actions
            </button>
          </div>
        )}
      </div>
    </section>
  )
}
