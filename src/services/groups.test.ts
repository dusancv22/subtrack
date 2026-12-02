import { describe, it, expect, vi } from 'vitest'
import type { SupabaseClient } from '@supabase/supabase-js'
import { createGroup, inviteMemberToGroup } from './groups'

/**
 * Minimal stand-in for the Supabase client: records the calls the group service
 * makes and returns the given result. The database rules themselves (who may
 * join a group) are covered by supabase/tests/group_membership_test.sql.
 */
function fakeClient(result: { data?: unknown; error?: { message: string } | null }) {
  const single = vi.fn().mockResolvedValue({ data: result.data ?? null, error: result.error ?? null })
  const select = vi.fn(() => ({ single }))
  const insert = vi.fn(() => ({ select }))
  const from = vi.fn(() => ({ insert }))
  const rpc = vi.fn().mockResolvedValue({ data: null, error: result.error ?? null })
  return { client: { from, rpc } as unknown as SupabaseClient, from, insert, rpc }
}

describe('createGroup', () => {
  it('inserts only the name and description; the database fills in created_by', async () => {
    const group = { id: 'g1', name: 'Household', description: 'Shared bills', created_by: 'u1' }
    const { client, from, insert } = fakeClient({ data: group })

    await expect(createGroup(client, 'Household', 'Shared bills')).resolves.toEqual(group)
    expect(from).toHaveBeenCalledWith('groups')
    expect(insert).toHaveBeenCalledWith({ name: 'Household', description: 'Shared bills' })
  })
})

describe('inviteMemberToGroup', () => {
  it('calls invite_member_to_group with the parameter names the database function expects', async () => {
    const { client, rpc } = fakeClient({ error: null })

    await inviteMemberToGroup(client, 'group-1', '  sam@example.com ')

    expect(rpc).toHaveBeenCalledWith('invite_member_to_group', {
      group_id_param: 'group-1',
      invited_user_email: 'sam@example.com',
    })
  })

  it('explains when the email has no SubTrack account', async () => {
    const { client } = fakeClient({ error: { message: 'User with email sam@example.com not found' } })

    await expect(inviteMemberToGroup(client, 'group-1', 'sam@example.com')).rejects.toThrow(
      'No user found with that email address. They need to sign up first.'
    )
  })

  it('explains that only the creator can invite', async () => {
    const { client } = fakeClient({ error: { message: 'Not authorized to invite members to this group' } })

    await expect(inviteMemberToGroup(client, 'group-1', 'sam@example.com')).rejects.toThrow(
      "Only the group's creator can invite members."
    )
  })
})
