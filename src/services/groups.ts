import type { SupabaseClient } from '@supabase/supabase-js'
import type { Group, GroupMember, User } from '@/types'

/**
 * Get all groups that the current user is a member of
 */
export async function getGroups(supabaseClient: SupabaseClient): Promise<Group[]> {
  const { data, error } = await supabaseClient
    .from('groups')
    .select(`
      *,
      group_members!inner(user_id)
    `)
    .order('created_at', { ascending: false })

  if (error) {
    console.error('Error fetching groups:', error)
    throw new Error(`Failed to fetch groups: ${error.message}`)
  }

  return data || []
}

/**
 * Get groups with member count
 */
export async function getGroupsWithMemberCount(supabaseClient: SupabaseClient): Promise<(Group & { member_count: number })[]> {
  const { data, error } = await supabaseClient
    .from('groups')
    .select(`
      *,
      group_members!inner(user_id),
      member_count:group_members(count)
    `)
    .order('created_at', { ascending: false })

  if (error) {
    console.error('Error fetching groups with member count:', error)
    throw new Error(`Failed to fetch groups: ${error.message}`)
  }

  return data?.map(group => ({
    ...group,
    member_count: group.member_count?.[0]?.count || 0
  })) || []
}

/**
 * Create a new group. The database fills in created_by with the signed-in user
 * and a trigger adds the creator as the group's first member.
 */
export async function createGroup(
  supabaseClient: SupabaseClient,
  name: string,
  description?: string
): Promise<Group> {
  const { data, error } = await supabaseClient
    .from('groups')
    .insert({
      name,
      description,
    })
    .select()
    .single()

  if (error) {
    console.error('Error creating group:', error)
    throw new Error(`Failed to create group: ${error.message}`)
  }

  return data
}

/**
 * Get group by ID
 */
export async function getGroupById(
  supabaseClient: SupabaseClient,
  groupId: string
): Promise<Group | null> {
  const { data, error } = await supabaseClient
    .from('groups')
    .select('*')
    .eq('id', groupId)
    .single()

  if (error) {
    if (error.code === 'PGRST116') {
      return null // Not found
    }
    console.error('Error fetching group:', error)
    throw new Error(`Failed to fetch group: ${error.message}`)
  }

  return data
}

/**
 * Update group information
 */
export async function updateGroup(
  supabaseClient: SupabaseClient,
  groupId: string,
  updates: { name?: string; description?: string }
): Promise<Group> {
  const { data, error } = await supabaseClient
    .from('groups')
    .update(updates)
    .eq('id', groupId)
    .select()
    .single()

  if (error) {
    console.error('Error updating group:', error)
    throw new Error(`Failed to update group: ${error.message}`)
  }

  return data
}

/**
 * Delete a group (only the creator can delete)
 */
export async function deleteGroup(
  supabaseClient: SupabaseClient,
  groupId: string
): Promise<void> {
  const { error } = await supabaseClient
    .from('groups')
    .delete()
    .eq('id', groupId)

  if (error) {
    console.error('Error deleting group:', error)
    throw new Error(`Failed to delete group: ${error.message}`)
  }
}

/**
 * Get members of a group
 */
export async function getGroupMembers(
  supabaseClient: SupabaseClient,
  groupId: string
): Promise<(GroupMember & { user: User })[]> {
  const { data, error } = await supabaseClient
    .from('group_members')
    .select(`
      *,
      user:users(*)
    `)
    .eq('group_id', groupId)
    .order('joined_at', { ascending: true })

  if (error) {
    console.error('Error fetching group members:', error)
    throw new Error(`Failed to fetch group members: ${error.message}`)
  }

  return data || []
}

/**
 * Add an existing SubTrack user to a group by email, through the
 * invite_member_to_group database function. Only the group's creator may do
 * this; no email is sent.
 */
export async function inviteMemberToGroup(
  supabaseClient: SupabaseClient,
  groupId: string,
  email: string
): Promise<void> {
  const { error } = await supabaseClient
    .rpc('invite_member_to_group', {
      group_id_param: groupId,
      invited_user_email: email.trim(),
    })

  if (error) {
    console.error('Error inviting member to group:', error)

    // Map the database function's messages to user-facing ones
    if (error.message.includes('not found')) {
      throw new Error('No user found with that email address. They need to sign up first.')
    }
    if (error.message.includes('Not authorized')) {
      throw new Error("Only the group's creator can invite members.")
    }

    throw new Error(`Failed to invite member: ${error.message}`)
  }
}

/**
 * Leave a group
 */
export async function leaveGroup(
  supabaseClient: SupabaseClient,
  groupId: string
): Promise<void> {
  const { error } = await supabaseClient
    .from('group_members')
    .delete()
    .eq('group_id', groupId)

  if (error) {
    console.error('Error leaving group:', error)
    throw new Error(`Failed to leave group: ${error.message}`)
  }
}

/**
 * Remove a member from a group (only group creator can do this)
 */
export async function removeMemberFromGroup(
  supabaseClient: SupabaseClient,
  groupId: string,
  userId: string
): Promise<void> {
  const { error } = await supabaseClient
    .from('group_members')
    .delete()
    .eq('group_id', groupId)
    .eq('user_id', userId)

  if (error) {
    console.error('Error removing member from group:', error)
    throw new Error(`Failed to remove member from group: ${error.message}`)
  }
}

/**
 * Check if user is a member of a group
 */
export async function isGroupMember(
  supabaseClient: SupabaseClient,
  groupId: string,
  userId?: string
): Promise<boolean> {
  let query = supabaseClient
    .from('group_members')
    .select('id')
    .eq('group_id', groupId)

  if (userId) {
    query = query.eq('user_id', userId)
  }

  const { data, error } = await query.single()

  if (error) {
    if (error.code === 'PGRST116') {
      return false // Not a member
    }
    console.error('Error checking group membership:', error)
    return false
  }

  return !!data
}

/**
 * Get group statistics
 */
export async function getGroupStats(
  supabaseClient: SupabaseClient,
  groupId: string
): Promise<{
  memberCount: number
  subscriptionCount: number
  totalMonthlyCost: number
  totalYearlyCost: number
}> {
  // Get member count
  const { count: memberCount, error: memberError } = await supabaseClient
    .from('group_members')
    .select('*', { count: 'exact', head: true })
    .eq('group_id', groupId)

  if (memberError) {
    console.error('Error fetching member count:', memberError)
    throw new Error(`Failed to fetch member count: ${memberError.message}`)
  }

  // Get subscription data
  const { data: subscriptions, error: subscriptionError } = await supabaseClient
    .from('subscriptions')
    .select('cost, billing_cycle')
    .eq('group_id', groupId)
    .eq('is_active', true)

  if (subscriptionError) {
    console.error('Error fetching group subscriptions:', subscriptionError)
    throw new Error(`Failed to fetch group subscriptions: ${subscriptionError.message}`)
  }

  // Calculate totals
  let totalMonthlyCost = 0
  let totalYearlyCost = 0

  subscriptions?.forEach(sub => {
    switch (sub.billing_cycle) {
      case 'daily':
        totalMonthlyCost += sub.cost * 30.44
        totalYearlyCost += sub.cost * 365
        break
      case 'weekly':
        totalMonthlyCost += sub.cost * 4.33
        totalYearlyCost += sub.cost * 52
        break
      case 'monthly':
        totalMonthlyCost += sub.cost
        totalYearlyCost += sub.cost * 12
        break
      case 'yearly':
        totalMonthlyCost += sub.cost / 12
        totalYearlyCost += sub.cost
        break
    }
  })

  return {
    memberCount: memberCount || 0,
    subscriptionCount: subscriptions?.length || 0,
    totalMonthlyCost,
    totalYearlyCost,
  }
}