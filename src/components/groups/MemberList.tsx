import { } from 'react'
import { useAuth } from '@/hooks/use-auth'
import { useGroupMembers, useRemoveMemberFromGroup } from '@/hooks/useGroups'
import { Badge, LoadingSpinner, ErrorMessage } from '@/components/ui'
import type { Group, GroupMember, User } from '@/types'

interface MemberListProps {
  group: Group
  onInviteMember: () => void
}

export function MemberList({ group, onInviteMember }: MemberListProps) {
  const { user } = useAuth()
  const { data: members = [], isLoading, error } = useGroupMembers(group.id)
  const removeMemberMutation = useRemoveMemberFromGroup()

  const isCreator = user?.id === group.created_by

  const handleRemoveMember = async (member: GroupMember & { user: User }) => {
    if (member.user_id === user?.id) {
      // User trying to remove themselves - should use leave group instead
      return
    }

    if (!confirm(`Are you sure you want to remove ${member.user.full_name || member.user.email} from the group?`)) {
      return
    }

    try {
      await removeMemberMutation.mutateAsync({
        groupId: group.id,
        userId: member.user_id,
      })
    } catch (error) {
      console.error('Failed to remove member:', error)
    }
  }

  const formatJoinDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <LoadingSpinner size="medium" />
        <span className="ml-2 text-gray-600">Loading members...</span>
      </div>
    )
  }

  if (error) {
    return (
      <ErrorMessage 
        message="Failed to load group members"
        onRetry={() => window.location.reload()}
      />
    )
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-900">
          Members ({members.length})
        </h3>
        {isCreator && (
          <button
            onClick={onInviteMember}
            className="inline-flex h-8 items-center rounded-lg bg-blue-600 px-2.5 text-[13px] font-medium text-white shadow-xs hover:bg-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Invite Member
          </button>
        )}
      </div>

      {/* Member List */}
      <div className="space-y-3">
        {members.map((member) => (
          <div
            key={member.id}
            className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-4 py-3 transition-colors hover:bg-slate-50"
          >
            <div className="flex items-center space-x-3">
              {/* Avatar */}
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-900">
                <span className="text-xs font-semibold text-white">
                  {member.user.full_name
                    ? member.user.full_name.charAt(0).toUpperCase()
                    : member.user.email.charAt(0).toUpperCase()
                  }
                </span>
              </div>

              {/* Member Info */}
              <div>
                <div className="flex items-center space-x-2">
                  <h4 className="text-sm font-medium text-gray-900">
                    {member.user.full_name || 'Anonymous User'}
                  </h4>
                  {member.user_id === group.created_by && (
                    <Badge variant="default">
                      Creator
                    </Badge>
                  )}
                  {member.user_id === user?.id && (
                    <Badge variant="default">
                      You
                    </Badge>
                  )}
                </div>
                <p className="text-sm text-gray-600">{member.user.email}</p>
                <p className="text-xs text-gray-500">
                  Joined {formatJoinDate(member.joined_at)}
                </p>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center space-x-2">
              {/* Remove Member Button (only for creator, not for themselves) */}
              {isCreator && member.user_id !== user?.id && (
                <button
                  onClick={() => handleRemoveMember(member)}
                  disabled={removeMemberMutation.isPending}
                  className="inline-flex items-center px-2 py-1 border border-transparent text-xs leading-4 font-medium rounded text-red-600 hover:text-red-700 hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {removeMemberMutation.isPending && removeMemberMutation.variables?.userId === member.user_id ? (
                    <>
                      <LoadingSpinner size="small" />
                      <span className="ml-1">Removing...</span>
                    </>
                  ) : (
                    <>
                      <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                      Remove
                    </>
                  )}
                </button>
              )}

              {/* Member Status Indicator */}
              <div className="w-2 h-2 bg-green-400 rounded-full" title="Active member" />
            </div>
          </div>
        ))}
      </div>

      {/* Empty State */}
      {members.length === 0 && (
        <div className="text-center py-8">
          <svg className="mx-auto h-12 w-12 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
          </svg>
          <h3 className="mt-2 text-sm font-medium text-gray-900">No members yet</h3>
          <p className="mt-1 text-sm text-gray-500">
            Start by inviting someone to join this group.
          </p>
          {isCreator && (
            <div className="mt-6">
              <button
                onClick={onInviteMember}
                className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              >
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Invite First Member
              </button>
            </div>
          )}
        </div>
      )}

      {/* Info Message */}
      {members.length > 0 && (
        <div className="mt-6 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
          <div className="flex">
            <svg className="w-5 h-5 text-gray-400 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
            </svg>
            <div className="ml-3">
              <p className="text-sm text-gray-600">
                All group members have equal access to view and manage shared subscriptions. 
                {isCreator ? ' As the group creator, you can invite new members and remove existing ones.' : ' Only the group creator can manage membership.'}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}