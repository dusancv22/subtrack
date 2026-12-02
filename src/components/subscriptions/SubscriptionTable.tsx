import React, { useState, useMemo } from 'react'
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable'
import { Badge, getSubscriptionUrgencyBadge, Button } from '@/components/ui'
import { useGroups } from '@/hooks/useGroups'
import { 
  formatCurrency, 
  formatDate, 
  daysUntil, 
  getSubscriptionUrgency,
  formatBillingCycle,
  cn 
} from '@/utils'
import { getPaymentMethodDisplayName } from '@/types/payment-method'
import { CreditCard, User, Users } from 'lucide-react'
import type { Subscription } from '@/types'

export interface SubscriptionTableProps {
  subscriptions: Subscription[]
  isLoading?: boolean
  error?: string | null
  onEdit?: (subscription: Subscription) => void
  onDelete?: (subscription: Subscription) => void
  onArchive?: (subscription: Subscription) => void
  onRestore?: (subscription: Subscription) => void
  emptyStateTitle?: string
  emptyStateDescription?: string
  emptyStateAction?: React.ReactNode
  className?: string
  showArchived?: boolean
}

type SortKey = 'name' | 'cost' | 'next_billing_date' | 'billing_cycle'
type SortOrder = 'asc' | 'desc'

export function SubscriptionTable({
  subscriptions,
  isLoading = false,
  error,
  onEdit,
  onDelete,
  onArchive,
  onRestore,
  emptyStateTitle = 'No subscriptions found',
  emptyStateDescription = 'Get started by adding your first subscription.',
  emptyStateAction,
  className,
}: SubscriptionTableProps) {
  const [sortBy, setSortBy] = useState<SortKey>('next_billing_date')
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc')
  
  const { data: groups = [] } = useGroups()

  const handleSort = (key: string) => {
    const sortKey = key as SortKey
    if (sortBy === sortKey) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')
    } else {
      setSortBy(sortKey)
      setSortOrder('asc')
    }
  }

  const sortedSubscriptions = useMemo(() => {
    if (!subscriptions.length) return []

    return [...subscriptions].sort((a, b) => {
      let aValue: any
      let bValue: any

      switch (sortBy) {
        case 'name':
          aValue = a.name.toLowerCase()
          bValue = b.name.toLowerCase()
          break
        case 'cost':
          aValue = a.cost
          bValue = b.cost
          break
        case 'next_billing_date':
          aValue = new Date(a.next_billing_date).getTime()
          bValue = new Date(b.next_billing_date).getTime()
          break
        case 'billing_cycle':
          const cycleOrder = { daily: 1, weekly: 2, monthly: 3, yearly: 4 }
          aValue = cycleOrder[a.billing_cycle]
          bValue = cycleOrder[b.billing_cycle]
          break
        default:
          return 0
      }

      if (aValue < bValue) return sortOrder === 'asc' ? -1 : 1
      if (aValue > bValue) return sortOrder === 'asc' ? 1 : -1
      return 0
    })
  }, [subscriptions, sortBy, sortOrder])

  const getGroupName = (groupId: string | null): string => {
    if (!groupId) return ''
    const group = groups.find(g => g.id === groupId)
    return group?.name || 'Unknown Group'
  }

  const columns: DataTableColumn<Subscription>[] = [
    {
      key: 'name',
      header: 'Subscription',
      sortable: true,
      render: (_, subscription) => (
        <div className="flex min-w-[160px] flex-col">
          <div className="font-medium text-slate-900">{subscription.name}</div>
          {subscription.description && (
            <div className="mt-0.5 text-xs text-slate-500">
              {subscription.description.length > 50 
                ? `${subscription.description.substring(0, 50)}...`
                : subscription.description
              }
            </div>
          )}
          {subscription.group_id && (
            <div className="mt-1 flex flex-col gap-1">
              <Badge variant="group" className="w-fit">
                <Users />
                {getGroupName(subscription.group_id)}
              </Badge>
              {subscription.creator && (
                <span className="text-xs text-slate-500">
                  Created by: {subscription.creator.full_name || subscription.creator.email}
                </span>
              )}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'cost',
      header: 'Cost',
      sortable: true,
      render: (_, subscription) => (
        <div className="flex flex-col">
          <div className="font-medium tabular-nums text-slate-900">
            {formatCurrency(subscription.cost, subscription.currency)}
          </div>
          <div className="text-xs text-slate-500">
            {formatBillingCycle(subscription.billing_cycle)}
          </div>
        </div>
      ),
    },
    {
      key: 'next_billing_date',
      header: 'Next Payment',
      sortable: true,
      render: (_, subscription) => {
        const days = daysUntil(subscription.next_billing_date)
        const badgeVariant = getSubscriptionUrgencyBadge(days)
        
        return (
          <div className="flex flex-col items-start gap-1">
            <div className="whitespace-nowrap text-sm tabular-nums text-slate-900">
              {formatDate(subscription.next_billing_date)}
            </div>
            {badgeVariant === 'normal' ? (
              <span className="text-xs tabular-nums text-slate-500">{days} days</span>
            ) : (
              <Badge variant={badgeVariant}>
                {days < 0 ? `${Math.abs(days)} days overdue` :
                 days === 0 ? 'Due today' :
                 days === 1 ? 'Due tomorrow' :
                 `${days} days`}
              </Badge>
            )}
          </div>
        )
      },
    },
    {
      key: 'payment_method',
      header: 'Payment Method',
      className: 'hidden lg:table-cell',
      headerClassName: 'hidden lg:table-cell',
      render: (_, subscription) => {
        if (!subscription.payment_method) {
          return (
            <div className="text-sm text-slate-400">
              No payment method
            </div>
          )
        }

        const displayName = getPaymentMethodDisplayName(subscription.payment_method)
        const isInactive = !subscription.payment_method.is_active

        return (
          <div className="flex flex-col">
            <div className={cn(
              "text-sm font-medium",
              isInactive ? "text-slate-400 line-through" : "text-slate-900"
            )}>
              {displayName}
            </div>
            {isInactive && (
              <div className="mt-0.5 text-xs text-red-600">
                Inactive
              </div>
            )}
            {subscription.payment_method.name !== displayName && (
              <div className="mt-0.5 text-xs text-slate-500">
                {subscription.payment_method.name}
              </div>
            )}
          </div>
        )
      },
    },
    {
      key: 'category',
      header: 'Category',
      className: 'hidden md:table-cell',
      headerClassName: 'hidden md:table-cell',
      render: (_, subscription) => (
        <div className={cn('text-sm', subscription.category ? 'text-slate-600' : 'text-slate-400')}>
          {subscription.category || 'Uncategorized'}
        </div>
      ),
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, subscription) => (
        <div className="flex items-center justify-end gap-1">
          {subscription.archived_at ? (
            // Show restore button for archived subscriptions
            onRestore && (
              <Button
                variant="ghost"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation()
                  onRestore(subscription)
                }}
                className="h-8 px-2.5 text-emerald-700 hover:text-emerald-800"
              >
                Restore
              </Button>
            )
          ) : (
            // Show edit and archive buttons for active subscriptions
            <>
              {onEdit && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation()
                    onEdit(subscription)
                  }}
                  className="h-8 px-2.5"
                >
                  Edit
                </Button>
              )}
              {onArchive && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation()
                    onArchive(subscription)
                  }}
                  className="h-8 px-2.5 text-amber-700 hover:text-amber-800"
                >
                  Archive
                </Button>
              )}
            </>
          )}
          {onDelete && (
            <Button
              variant="ghost"
              size="sm"
              onClick={(e) => {
                e.stopPropagation()
                onDelete(subscription)
              }}
              className="h-8 px-2.5 text-red-600 hover:bg-red-50 hover:text-red-700"
            >
              Delete
            </Button>
          )}
        </div>
      ),
      className: 'text-right',
      headerClassName: 'text-right',
    },
  ]

  const getRowClassName = (subscription: Subscription): string => {
    const urgency = getSubscriptionUrgency(subscription.next_billing_date)
    
    // Rows stay neutral; the due-date badge carries urgency. Overdue rows get a faint red wash.
    return cn(
      urgency === 'overdue' && 'bg-red-50/50 hover:bg-red-50'
    )
  }

  const emptyState = {
    icon: <CreditCard />,
    title: emptyStateTitle,
    description: emptyStateDescription,
    action: emptyStateAction,
  }

  return (
    <DataTable
      data={sortedSubscriptions}
      columns={columns}
      isLoading={isLoading}
      error={error}
      emptyState={emptyState}
      sortBy={sortBy}
      sortOrder={sortOrder}
      onSort={handleSort}
      rowClassName={getRowClassName}
      className={className}
    />
  )
}

// Helper component for subscription status indicators
export function SubscriptionStatusIndicator({ subscription }: { subscription: Subscription }) {
  const days = daysUntil(subscription.next_billing_date)
  const badgeVariant = getSubscriptionUrgencyBadge(days)
  
  return (
    <Badge variant={badgeVariant}>
      {days < 0 ? `${Math.abs(days)} days overdue` :
       days === 0 ? 'Due today' :
       days === 1 ? 'Due tomorrow' :
       `${days} days`}
    </Badge>
  )
}

// Helper component for subscription context badge
export function SubscriptionContextBadge({ subscription }: { subscription: Subscription }) {
  const { data: groups = [] } = useGroups()
  
  if (!subscription.group_id) {
    return (
      <Badge variant="personal">
        <User />
        Personal
      </Badge>
    )
  }
  
  const group = groups.find(g => g.id === subscription.group_id)
  return (
    <Badge variant="group">
      <Users />
      {group?.name || 'Unknown Group'}
    </Badge>
  )
}