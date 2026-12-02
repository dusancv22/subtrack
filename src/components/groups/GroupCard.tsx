import { useState } from 'react'
import { Badge } from '@/components/ui'
import { ChevronRight, CreditCard, MoreVertical, Users } from 'lucide-react'
import { useAuth } from '@/hooks/use-auth'
import { useGroupStats, useLeaveGroup, useDeleteGroup } from '@/hooks/useGroups'
import type { Group } from '@/types'

interface GroupCardProps {
  group: Group
  onViewDetails: (group: Group) => void
  onEdit?: (group: Group) => void
  /** Opens the invite dialog. Only the group's creator can invite members. */
  onInvite?: (group: Group) => void
}

export function GroupCard({ group, onViewDetails, onEdit, onInvite }: GroupCardProps) {
  const { user } = useAuth()
  const { data: stats, isLoading: statsLoading } = useGroupStats(group.id)
  const leaveGroupMutation = useLeaveGroup()
  const deleteGroupMutation = useDeleteGroup()
  const [showActions, setShowActions] = useState(false)

  const isCreator = user?.id === group.created_by
  const isLeaving = leaveGroupMutation.isPending
  const isDeleting = deleteGroupMutation.isPending

  const handleLeaveGroup = async () => {
    if (!confirm('Are you sure you want to leave this group? You will lose access to all shared subscriptions.')) {
      return
    }

    try {
      await leaveGroupMutation.mutateAsync(group.id)
    } catch (error) {
      console.error('Failed to leave group:', error)
    }
  }

  const handleDeleteGroup = async () => {
    if (!confirm(`Are you sure you want to delete "${group.name}"? This action cannot be undone and will remove all shared subscriptions.`)) {
      return
    }

    try {
      await deleteGroupMutation.mutateAsync(group.id)
    } catch (error) {
      console.error('Failed to delete group:', error)
    }
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount)
  }

  return (
    <div className="panel flex flex-col transition-colors hover:border-slate-300">
      {/* Header */}
      <div className="px-5 pb-4 pt-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h3 className="truncate text-base font-semibold text-slate-900">{group.name}</h3>
              {isCreator && (
                <Badge variant="default">
                  Creator
                </Badge>
              )}
            </div>
            {group.description && (
              <p className="mt-1 line-clamp-2 text-[13px] text-slate-600">
                {group.description}
              </p>
            )}
            <p className="mt-1 text-xs text-slate-500">
              Created {new Date(group.created_at).toLocaleDateString()}
            </p>
          </div>
          
          {/* Actions Dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowActions(!showActions)}
              className="-mr-1.5 -mt-1 rounded-md p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              disabled={isLeaving || isDeleting}
              aria-label="Group actions"
              aria-expanded={showActions}
            >
              <MoreVertical className="h-4 w-4" />
            </button>
            
            {showActions && (
              <div className="absolute right-0 z-10 mt-1 w-48 rounded-lg border border-slate-200 bg-white shadow-lg">
                <div className="p-1">
                  <button
                    onClick={() => {
                      onViewDetails(group)
                      setShowActions(false)
                    }}
                    className="block w-full rounded-md px-2 py-1.5 text-left text-sm text-slate-700 hover:bg-slate-100"
                  >
                    View Details
                  </button>

                  {isCreator && onInvite && (
                    <button
                      onClick={() => {
                        onInvite(group)
                        setShowActions(false)
                      }}
                      className="block w-full rounded-md px-2 py-1.5 text-left text-sm text-slate-700 hover:bg-slate-100"
                    >
                      Invite Member
                    </button>
                  )}

                  {isCreator && onEdit && (
                    <button
                      onClick={() => {
                        onEdit(group)
                        setShowActions(false)
                      }}
                      className="block w-full rounded-md px-2 py-1.5 text-left text-sm text-slate-700 hover:bg-slate-100"
                    >
                      Edit Group
                    </button>
                  )}
                  
                  {!isCreator && (
                    <button
                      onClick={() => {
                        handleLeaveGroup()
                        setShowActions(false)
                      }}
                      disabled={isLeaving}
                      className="block w-full rounded-md px-2 py-1.5 text-left text-sm text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isLeaving ? 'Leaving...' : 'Leave Group'}
                    </button>
                  )}
                  
                  {isCreator && (
                    <button
                      onClick={() => {
                        handleDeleteGroup()
                        setShowActions(false)
                      }}
                      disabled={isDeleting}
                      className="block w-full rounded-md px-2 py-1.5 text-left text-sm text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isDeleting ? 'Deleting...' : 'Delete Group'}
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="flex-1 px-5 pb-5">
        {statsLoading ? (
          <div className="space-y-3">
            <div className="h-3.5 animate-pulse rounded bg-slate-100" />
            <div className="h-3.5 w-3/4 animate-pulse rounded bg-slate-100" />
            <div className="h-3.5 w-1/2 animate-pulse rounded bg-slate-100" />
          </div>
        ) : stats ? (
          <div className="space-y-4">
            {/* Member and Subscription Counts */}
            <div className="flex items-center gap-4 text-[13px] text-slate-600">
              <div className="flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-slate-400" />
                <span className="tabular-nums">{stats.memberCount} members</span>
              </div>

              <div className="flex items-center gap-1.5">
                <CreditCard className="h-3.5 w-3.5 text-slate-400" />
                <span className="tabular-nums">{stats.subscriptionCount} subscriptions</span>
              </div>
            </div>

            {/* Spending Summary */}
            <div className="grid grid-cols-2 divide-x divide-slate-100 rounded-lg border border-slate-200">
              <div className="px-3 py-2.5">
                <div className="text-xs text-slate-500">Monthly Total</div>
                <div className="mt-0.5 text-base font-semibold tabular-nums text-slate-900">
                  {formatCurrency(stats.totalMonthlyCost)}
                </div>
              </div>

              <div className="px-3 py-2.5">
                <div className="text-xs text-slate-500">Yearly Total</div>
                <div className="mt-0.5 text-base font-semibold tabular-nums text-slate-900">
                  {formatCurrency(stats.totalYearlyCost)}
                </div>
              </div>
            </div>

            {/* Per Member Cost */}
            {stats.memberCount > 0 && (
              <div className="text-[13px] tabular-nums text-slate-500">
                <span className="font-medium text-slate-900">{formatCurrency(stats.totalMonthlyCost / stats.memberCount)}</span> per member monthly
              </div>
            )}
          </div>
        ) : (
          <div className="text-sm text-slate-500">
            No stats available
          </div>
        )}
      </div>

      {/* Footer Actions */}
      <div className="border-t border-slate-100">
        <button
          onClick={() => onViewDetails(group)}
          className="flex w-full items-center justify-between rounded-b-xl px-5 py-3 text-[13px] font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
        >
          View Details
          <ChevronRight className="h-4 w-4 text-slate-400" />
        </button>
      </div>
    </div>
  )
}

