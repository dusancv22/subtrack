import { useState, useRef, useEffect } from 'react'
import { useAuth } from '@/hooks/use-auth'
import { useLeaveGroup, useDeleteGroup } from '@/hooks/useGroups'
import { LoadingSpinner, Button } from '@/components/ui'
import type { Group } from '@/types'

interface GroupActionsProps {
  group: Group
  onViewDetails: () => void
  onEdit?: () => void
  onInviteMembers?: () => void
  variant?: 'dropdown' | 'buttons'
  size?: 'sm' | 'md' | 'lg'
}

export function GroupActions({ 
  group, 
  onViewDetails, 
  onEdit, 
  onInviteMembers,
  variant = 'dropdown',
  size = 'md'
}: GroupActionsProps) {
  const { user } = useAuth()
  const [showDropdown, setShowDropdown] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const leaveGroupMutation = useLeaveGroup()
  const deleteGroupMutation = useDeleteGroup()

  const isCreator = user?.id === group.created_by
  const isLoading = leaveGroupMutation.isPending || deleteGroupMutation.isPending

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [])

  const handleLeaveGroup = async () => {
    if (!confirm('Are you sure you want to leave this group? You will lose access to all shared subscriptions.')) {
      return
    }

    try {
      await leaveGroupMutation.mutateAsync(group.id)
      setShowDropdown(false)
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
      setShowDropdown(false)
    } catch (error) {
      console.error('Failed to delete group:', error)
    }
  }

  const buttonSizeClasses = {
    sm: 'px-2 py-1 text-xs',
    md: 'px-3 py-2 text-sm',
    lg: 'px-4 py-2 text-base'
  }

  const iconSizeClasses = {
    sm: 'w-3 h-3',
    md: 'w-4 h-4',
    lg: 'w-5 h-5'
  }

  if (variant === 'buttons') {
    const buttonSize = size === 'sm' ? 'sm' : size === 'lg' ? 'lg' : 'default'
    return (
      <div className="flex items-center space-x-2">
        <Button
          variant="outline"
          size={buttonSize}
          onClick={onViewDetails}
        >
          <svg className={`${iconSizeClasses[size]} mr-1`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
          </svg>
          View
        </Button>

        {isCreator && onInviteMembers && (
          <Button
            variant="default"
            size={buttonSize}
            onClick={onInviteMembers}
          >
            <svg className={`${iconSizeClasses[size]} mr-1`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Invite
          </Button>
        )}

        {isCreator && onEdit && (
          <Button
            variant="outline"
            size={buttonSize}
            onClick={onEdit}
          >
            <svg className={`${iconSizeClasses[size]} mr-1`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
            Edit
          </Button>
        )}
      </div>
    )
  }

  // Dropdown variant
  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setShowDropdown(!showDropdown)}
        disabled={isLoading}
        className={`inline-flex items-center text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed ${buttonSizeClasses[size]}`}
      >
        {isLoading ? (
          <LoadingSpinner size="small" />
        ) : (
          <svg className={iconSizeClasses[size]} fill="currentColor" viewBox="0 0 20 20">
            <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" />
          </svg>
        )}
      </button>

      {showDropdown && (
        <div className="absolute right-0 mt-1 w-48 bg-white rounded-md shadow-lg border border-gray-200 z-10">
          <div className="py-1">
            {/* View Details */}
            <button
              onClick={() => {
                onViewDetails()
                setShowDropdown(false)
              }}
              className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 focus:bg-gray-50 focus:outline-none"
            >
              <div className="flex items-center">
                <svg className="w-4 h-4 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
                View Details
              </div>
            </button>

            {/* Creator-only actions */}
            {isCreator && (
              <>
                {onInviteMembers && (
                  <button
                    onClick={() => {
                      onInviteMembers()
                      setShowDropdown(false)
                    }}
                    className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 focus:bg-gray-50 focus:outline-none"
                  >
                    <div className="flex items-center">
                      <svg className="w-4 h-4 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                      </svg>
                      Invite Members
                    </div>
                  </button>
                )}

                {onEdit && (
                  <button
                    onClick={() => {
                      onEdit()
                      setShowDropdown(false)
                    }}
                    className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 focus:bg-gray-50 focus:outline-none"
                  >
                    <div className="flex items-center">
                      <svg className="w-4 h-4 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                      </svg>
                      Edit Group
                    </div>
                  </button>
                )}

                <div className="border-t border-gray-100 my-1" />

                {/* Delete Group */}
                <button
                  onClick={() => {
                    handleDeleteGroup()
                  }}
                  disabled={deleteGroupMutation.isPending}
                  className="block w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 focus:bg-red-50 focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <div className="flex items-center">
                    {deleteGroupMutation.isPending ? (
                      <>
                        <LoadingSpinner size="small" />
                        <span className="ml-3">Deleting...</span>
                      </>
                    ) : (
                      <>
                        <svg className="w-4 h-4 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                        Delete Group
                      </>
                    )}
                  </div>
                </button>
              </>
            )}

            {/* Member actions */}
            {!isCreator && (
              <>
                <div className="border-t border-gray-100 my-1" />
                
                {/* Leave Group */}
                <button
                  onClick={() => {
                    handleLeaveGroup()
                  }}
                  disabled={leaveGroupMutation.isPending}
                  className="block w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 focus:bg-red-50 focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <div className="flex items-center">
                    {leaveGroupMutation.isPending ? (
                      <>
                        <LoadingSpinner size="small" />
                        <span className="ml-3">Leaving...</span>
                      </>
                    ) : (
                      <>
                        <svg className="w-4 h-4 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                        </svg>
                        Leave Group
                      </>
                    )}
                  </div>
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}