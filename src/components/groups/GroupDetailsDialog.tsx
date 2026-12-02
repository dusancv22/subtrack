import { useState } from 'react'
import { useAuth } from '@/hooks/use-auth'
import { useGroup, useGroupStats } from '@/hooks/useGroups'
import { LoadingSpinner, Badge } from '@/components/ui'
import { Tabs } from '@/components/ui/Tabs'
import { MemberList } from './MemberList'
import { InviteMemberDialog } from './InviteMemberDialog'

interface GroupDetailsDialogProps {
  isOpen: boolean
  onClose: () => void
  groupId: string | null
}

export function GroupDetailsDialog({ isOpen, onClose, groupId }: GroupDetailsDialogProps) {
  const { user } = useAuth()
  const { data: group, isLoading: groupLoading } = useGroup(groupId || '')
  const { data: stats, isLoading: statsLoading } = useGroupStats(groupId || '')
  // The tab bar below renders no tab triggers yet (groups UI is in progress), so
  // the active tab stays on "overview".
  const [activeTab] = useState('overview')
  const [showInviteDialog, setShowInviteDialog] = useState(false)

  if (!isOpen || !groupId) return null

  const isCreator = user?.id === group?.created_by
  const isLoading = groupLoading || statsLoading

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  }


  return (
    <>
      <div className="fixed inset-0 z-50 overflow-y-auto">
        <div className="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
          {/* Background overlay */}
          <div 
            className="fixed inset-0 bg-slate-900/40 transition-opacity"
            onClick={onClose}
          />

          {/* Dialog */}
          <div className="relative inline-block w-full transform overflow-hidden rounded-xl border border-slate-200 bg-white text-left align-bottom shadow-xl transition-all sm:my-8 sm:w-full sm:max-w-3xl sm:align-middle">
            {isLoading ? (
              <div className="flex items-center justify-center py-16">
                <LoadingSpinner size="large" />
                <span className="ml-3 text-sm text-slate-500">Loading group details...</span>
              </div>
            ) : !group ? (
              <div className="p-6">
                <div className="text-center py-8">
                  <svg className="mx-auto h-12 w-12 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L5.08 16.5c-.77.833.192 2.5 1.732 2.5z" />
                  </svg>
                  <h3 className="mt-2 text-sm font-medium text-gray-900">Group not found</h3>
                  <p className="mt-1 text-sm text-gray-500">
                    This group may have been deleted or you may not have permission to view it.
                  </p>
                  <button
                    onClick={onClose}
                    className="mt-4 inline-flex h-9 items-center rounded-lg border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 shadow-xs hover:bg-slate-50"
                  >
                    Close
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* Header */}
                <div className="border-b border-slate-200 bg-white px-6 py-4">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-semibold text-slate-900">{group.name}</h3>
                      {isCreator && (
                        <Badge variant="default">
                          Creator
                        </Badge>
                      )}
                    </div>
                    <button
                      onClick={onClose}
                      className="rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      aria-label="Close"
                    >
                      <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                  {group.description && (
                    <p className="mt-1 text-sm text-slate-600">{group.description}</p>
                  )}
                  <p className="mt-1 text-xs text-gray-500">
                    Created {formatDate(group.created_at)}
                  </p>
                </div>

                {/* Tabs */}
                <div>
                  {/* Planned tabs: Overview, Members, Settings. No tab triggers are rendered yet. */}
                  <Tabs value={activeTab} />
                </div>

                {/* Content */}
                <div className="max-h-[28rem] overflow-y-auto p-6">
                  {activeTab === 'overview' && (
                    <div className="space-y-6">
                      {/* Stats Overview */}
                      {stats && (
                        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-slate-200 bg-slate-200 lg:grid-cols-4">
                          <div className="bg-white px-4 py-3">
                            <div className="flex items-center">
                              <svg className="mr-2.5 h-4 w-4 text-slate-400" fill="currentColor" viewBox="0 0 20 20">
                                <path d="M13 6a3 3 0 11-6 0 3 3 0 016 0zM18 8a2 2 0 11-4 0 2 2 0 014 0zM14 15a4 4 0 00-8 0v3h8v-3z" />
                              </svg>
                              <div>
                                <p className="text-xs font-medium text-slate-500">Members</p>
                                <p className="text-xl font-semibold tabular-nums text-slate-900">{stats.memberCount}</p>
                              </div>
                            </div>
                          </div>

                          <div className="bg-white px-4 py-3">
                            <div className="flex items-center">
                              <svg className="mr-2.5 h-4 w-4 text-slate-400" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M4 4a2 2 0 00-2 2v4a2 2 0 002 2V6h10a2 2 0 00-2-2H4zm2 6a2 2 0 012-2h8a2 2 0 012 2v4a2 2 0 01-2 2H8a2 2 0 01-2-2v-4zm6 4a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                              </svg>
                              <div>
                                <p className="text-xs font-medium text-slate-500">Subscriptions</p>
                                <p className="text-xl font-semibold tabular-nums text-slate-900">{stats.subscriptionCount}</p>
                              </div>
                            </div>
                          </div>

                          <div className="bg-white px-4 py-3">
                            <div className="flex items-center">
                              <svg className="mr-2.5 h-4 w-4 text-slate-400" fill="currentColor" viewBox="0 0 20 20">
                                <path d="M8.433 7.418c.155-.103.346-.196.567-.267v1.698a2.305 2.305 0 01-.567-.267C8.07 8.34 8 8.114 8 8c0-.114.07-.34.433-.582zM11 12.849v-1.698c.22.071.412.164.567.267.364.243.433.468.433.582 0 .114-.07.34-.433.582a2.305 2.305 0 01-.567.267z" />
                                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-13a1 1 0 10-2 0v.092a4.535 4.535 0 00-1.676.662C6.602 6.234 6 7.009 6 8c0 .99.602 1.765 1.324 2.246.48.32 1.054.545 1.676.662v1.941c-.391-.127-.68-.317-.843-.504a1 1 0 10-1.51 1.31c.562.649 1.413 1.076 2.353 1.253V15a1 1 0 102 0v-.092a4.535 4.535 0 001.676-.662C13.398 13.766 14 12.991 14 12c0-.99-.602-1.765-1.324-2.246A4.535 4.535 0 0011 9.092V7.151c.391.127.68.317.843.504a1 1 0 101.511-1.31c-.563-.649-1.413-1.076-2.354-1.253V5z" clipRule="evenodd" />
                              </svg>
                              <div>
                                <p className="text-xs font-medium text-slate-500">Monthly</p>
                                <p className="text-xl font-semibold tabular-nums text-slate-900">{formatCurrency(stats.totalMonthlyCost)}</p>
                              </div>
                            </div>
                          </div>

                          <div className="bg-white px-4 py-3">
                            <div className="flex items-center">
                              <svg className="mr-2.5 h-4 w-4 text-slate-400" fill="currentColor" viewBox="0 0 20 20">
                                <path d="M8.433 7.418c.155-.103.346-.196.567-.267v1.698a2.305 2.305 0 01-.567-.267C8.07 8.34 8 8.114 8 8c0-.114.07-.34.433-.582zM11 12.849v-1.698c.22.071.412.164.567.267.364.243.433.468.433.582 0 .114-.07.34-.433.582a2.305 2.305 0 01-.567.267z" />
                                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-13a1 1 0 10-2 0v.092a4.535 4.535 0 00-1.676.662C6.602 6.234 6 7.009 6 8c0 .99.602 1.765 1.324 2.246.48.32 1.054.545 1.676.662v1.941c-.391-.127-.68-.317-.843-.504a1 1 0 10-1.51 1.31c.562.649 1.413 1.076 2.353 1.253V15a1 1 0 102 0v-.092a4.535 4.535 0 001.676-.662C13.398 13.766 14 12.991 14 12c0-.99-.602-1.765-1.324-2.246A4.535 4.535 0 0011 9.092V7.151c.391.127.68.317.843.504a1 1 0 101.511-1.31c-.563-.649-1.413-1.076-2.354-1.253V5z" clipRule="evenodd" />
                              </svg>
                              <div>
                                <p className="text-xs font-medium text-slate-500">Yearly</p>
                                <p className="text-xl font-semibold tabular-nums text-slate-900">{formatCurrency(stats.totalYearlyCost)}</p>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Cost Breakdown */}
                      {stats && stats.memberCount > 0 && (
                        <div className="rounded-lg border border-slate-200 p-4">
                          <h4 className="mb-2 text-[13px] font-medium text-slate-700">Cost Per Member</h4>
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <p className="text-xs text-slate-500">Monthly</p>
                              <p className="text-base font-semibold tabular-nums text-slate-900">
                                {formatCurrency(stats.totalMonthlyCost / stats.memberCount)}
                              </p>
                            </div>
                            <div>
                              <p className="text-xs text-slate-500">Yearly</p>
                              <p className="text-base font-semibold tabular-nums text-slate-900">
                                {formatCurrency(stats.totalYearlyCost / stats.memberCount)}
                              </p>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Group Info */}
                      <div className="space-y-3">
                        <h4 className="text-[13px] font-medium text-slate-700">Group Information</h4>
                        <dl className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                          <div className="flex justify-between px-4 py-2.5">
                            <dt className="text-sm text-slate-500">Created</dt>
                            <dd className="text-sm tabular-nums text-slate-900">{formatDate(group.created_at)}</dd>
                          </div>
                          <div className="flex justify-between px-4 py-2.5">
                            <dt className="text-sm text-slate-500">Last Updated</dt>
                            <dd className="text-sm tabular-nums text-slate-900">{formatDate(group.updated_at)}</dd>
                          </div>
                          <div className="flex justify-between px-4 py-2.5">
                            <dt className="text-sm text-slate-500">Group ID</dt>
                            <dd className="text-sm tabular-nums text-slate-500">{group.id.slice(0, 8)}...</dd>
                          </div>
                        </dl>
                      </div>
                    </div>
                  )}

                  {activeTab === 'members' && (
                    <MemberList
                      group={group}
                      onInviteMember={() => setShowInviteDialog(true)}
                    />
                  )}

                  {activeTab === 'settings' && (
                    <div className="space-y-6">
                      <div>
                        <h4 className="text-sm font-medium text-gray-900 mb-3">Group Settings</h4>
                        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                          <div className="flex">
                            <svg className="mt-0.5 h-4 w-4 text-slate-400" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                            </svg>
                            <div className="ml-3">
                              <h3 className="text-sm font-medium text-slate-900">
                                Settings feature coming soon
                              </h3>
                              <p className="mt-1 text-[13px] text-slate-600">
                                Group settings like editing name/description, notification preferences, 
                                and privacy settings will be available in a future update.
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Invite Member Dialog */}
      <InviteMemberDialog
        isOpen={showInviteDialog}
        onClose={() => setShowInviteDialog(false)}
        group={group || null}
        onSuccess={() => {
          // Invitation successful, dialog will close automatically
        }}
      />
    </>
  )
}