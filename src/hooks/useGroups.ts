import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuth } from './use-auth'
import { supabase } from '@/lib/supabase'
import { QUERY_KEYS } from '@/constants'
import type { Group, GroupMember, User } from '@/types'
import {
  getGroups,
  getGroupsWithMemberCount,
  createGroup,
  getGroupById,
  updateGroup,
  deleteGroup,
  getGroupMembers,
  inviteMemberToGroup,
  leaveGroup,
  removeMemberFromGroup,
  isGroupMember,
  getGroupStats,
} from '@/services/groups'

/**
 * Get all groups that the current user is a member of
 */
export function useGroups() {
  const { isAuthenticated } = useAuth()

  return useQuery({
    queryKey: QUERY_KEYS.groups,
    queryFn: () => getGroups(supabase),
    enabled: isAuthenticated,
    staleTime: 10 * 60 * 1000, // 10 minutes - groups don't change frequently
  })
}

/**
 * Get groups with member count
 */
export function useGroupsWithMemberCount() {
  const { isAuthenticated } = useAuth()

  return useQuery({
    queryKey: [...QUERY_KEYS.groups, 'with-member-count'],
    queryFn: () => getGroupsWithMemberCount(supabase),
    enabled: isAuthenticated,
    staleTime: 5 * 60 * 1000, // 5 minutes - member counts might change more frequently
  })
}

/**
 * Get a specific group by ID
 */
export function useGroup(groupId: string) {
  const { isAuthenticated } = useAuth()

  return useQuery({
    queryKey: [...QUERY_KEYS.groups, groupId],
    queryFn: () => getGroupById(supabase, groupId),
    enabled: isAuthenticated && !!groupId,
    staleTime: 15 * 60 * 1000, // 15 minutes - individual group data is stable
  })
}

/**
 * Get members of a group
 */
export function useGroupMembers(groupId: string) {
  const { isAuthenticated } = useAuth()

  return useQuery({
    queryKey: QUERY_KEYS.groupMembers(groupId),
    queryFn: () => getGroupMembers(supabase, groupId),
    enabled: isAuthenticated && !!groupId,
    staleTime: 5 * 60 * 1000, // 5 minutes - member lists can change
  })
}

/**
 * Check if user is a member of a specific group
 */
export function useIsGroupMember(groupId: string, userId?: string) {
  const { isAuthenticated } = useAuth()

  return useQuery({
    queryKey: [...QUERY_KEYS.groups, groupId, 'membership', userId],
    queryFn: () => isGroupMember(supabase, groupId, userId),
    enabled: isAuthenticated && !!groupId,
    staleTime: 10 * 60 * 1000, // 10 minutes - membership status is relatively stable
  })
}

/**
 * Get group statistics
 */
export function useGroupStats(groupId: string) {
  const { isAuthenticated } = useAuth()

  return useQuery({
    queryKey: [...QUERY_KEYS.groups, groupId, 'stats'],
    queryFn: () => getGroupStats(supabase, groupId),
    enabled: isAuthenticated && !!groupId,
    staleTime: 5 * 60 * 1000, // 5 minutes - stats might change with subscription updates
  })
}

/**
 * Create a new group
 */
export function useCreateGroup() {
  useAuth() // result unused; call kept to preserve existing hook behavior
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ name, description }: { name: string; description?: string }) =>
      createGroup(supabase, name, description),
    onSuccess: (newGroup) => {
      // Invalidate and refetch groups list
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.groups })
      
      // Add the new group to the cache optimistically
      queryClient.setQueryData(QUERY_KEYS.groups, (oldData: Group[] = []) => [
        newGroup,
        ...oldData,
      ])
    },
    onError: (error) => {
      console.error('Error creating group:', error)
    },
  })
}

/**
 * Update group information
 */
export function useUpdateGroup() {
  useAuth() // result unused; call kept to preserve existing hook behavior
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ 
      groupId, 
      updates 
    }: { 
      groupId: string; 
      updates: { name?: string; description?: string } 
    }) => updateGroup(supabase, groupId, updates),
    onSuccess: (updatedGroup) => {
      // Invalidate groups list
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.groups })
      
      // Update the specific group in cache
      queryClient.setQueryData([...QUERY_KEYS.groups, updatedGroup.id], updatedGroup)
      
      // Update group in the groups list
      queryClient.setQueryData(QUERY_KEYS.groups, (oldData: Group[] = []) =>
        oldData.map(group => group.id === updatedGroup.id ? updatedGroup : group)
      )
    },
    onError: (error) => {
      console.error('Error updating group:', error)
    },
  })
}

/**
 * Delete a group
 */
export function useDeleteGroup() {
  useAuth() // result unused; call kept to preserve existing hook behavior
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (groupId: string) => deleteGroup(supabase, groupId),
    onSuccess: (_, deletedGroupId) => {
      // Invalidate groups list
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.groups })
      
      // Remove group from cache
      queryClient.removeQueries({ queryKey: [...QUERY_KEYS.groups, deletedGroupId] })
      queryClient.removeQueries({ queryKey: QUERY_KEYS.groupMembers(deletedGroupId) })
      
      // Remove from groups list
      queryClient.setQueryData(QUERY_KEYS.groups, (oldData: Group[] = []) =>
        oldData.filter(group => group.id !== deletedGroupId)
      )
      
      // Also invalidate subscription queries since group subscriptions will be affected
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.subscriptions })
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.dashboardMetrics })
    },
    onError: (error) => {
      console.error('Error deleting group:', error)
    },
  })
}

/**
 * Invite a member to a group
 */
export function useInviteMemberToGroup() {
  useAuth() // result unused; call kept to preserve existing hook behavior
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ groupId, email }: { groupId: string; email: string }) =>
      inviteMemberToGroup(supabase, groupId, email),
    onSuccess: (_, { groupId }) => {
      // Invalidate group members list
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.groupMembers(groupId) })
      queryClient.invalidateQueries({ queryKey: [...QUERY_KEYS.groups, 'with-member-count'] })
      queryClient.invalidateQueries({ queryKey: [...QUERY_KEYS.groups, groupId, 'stats'] })
    },
    onError: (error) => {
      console.error('Error inviting member to group:', error)
    },
  })
}

/**
 * Leave a group
 */
export function useLeaveGroup() {
  useAuth() // result unused; call kept to preserve existing hook behavior
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (groupId: string) => leaveGroup(supabase, groupId),
    onSuccess: (_, groupId) => {
      // Invalidate and refetch groups (user is no longer a member)
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.groups })
      
      // Remove group-specific data from cache
      queryClient.removeQueries({ queryKey: [...QUERY_KEYS.groups, groupId] })
      queryClient.removeQueries({ queryKey: QUERY_KEYS.groupMembers(groupId) })
      
      // Remove group from groups list
      queryClient.setQueryData(QUERY_KEYS.groups, (oldData: Group[] = []) =>
        oldData.filter(group => group.id !== groupId)
      )
      
      // Invalidate subscription queries (group subscriptions no longer accessible)
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.subscriptions })
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.dashboardMetrics })
    },
    onError: (error) => {
      console.error('Error leaving group:', error)
    },
  })
}

/**
 * Remove a member from a group (group creator only)
 */
export function useRemoveMemberFromGroup() {
  useAuth() // result unused; call kept to preserve existing hook behavior
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ groupId, userId }: { groupId: string; userId: string }) =>
      removeMemberFromGroup(supabase, groupId, userId),
    onSuccess: (_, { groupId, userId }) => {
      // Invalidate group members list
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.groupMembers(groupId) })
      queryClient.invalidateQueries({ queryKey: [...QUERY_KEYS.groups, 'with-member-count'] })
      queryClient.invalidateQueries({ queryKey: [...QUERY_KEYS.groups, groupId, 'stats'] })
      
      // Remove member from cached members list
      queryClient.setQueryData(
        QUERY_KEYS.groupMembers(groupId),
        (oldData: (GroupMember & { user: User })[] = []) =>
          oldData.filter(member => member.user_id !== userId)
      )
    },
    onError: (error) => {
      console.error('Error removing member from group:', error)
    },
  })
}

/**
 * Hook for group-related utilities
 */
export function useGroupUtils() {
  const queryClient = useQueryClient()

  const refreshGroups = () => {
    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.groups })
  }

  const refreshGroupMembers = (groupId: string) => {
    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.groupMembers(groupId) })
  }

  const prefetchGroup = (groupId: string) => {
    useAuth() // result unused; call kept to preserve existing hook behavior
    queryClient.prefetchQuery({
      queryKey: [...QUERY_KEYS.groups, groupId],
      queryFn: () => getGroupById(supabase, groupId),
      staleTime: 15 * 60 * 1000,
    })
  }

  const prefetchGroupMembers = (groupId: string) => {
    useAuth() // result unused; call kept to preserve existing hook behavior
    queryClient.prefetchQuery({
      queryKey: QUERY_KEYS.groupMembers(groupId),
      queryFn: () => getGroupMembers(supabase, groupId),
      staleTime: 5 * 60 * 1000,
    })
  }

  return {
    refreshGroups,
    refreshGroupMembers,
    prefetchGroup,
    prefetchGroupMembers,
  }
}