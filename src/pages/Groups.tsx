import { useState } from 'react'
import { useAuth } from '@/hooks/use-auth'
import { useGroups } from '@/hooks/useGroups'
import { Button, Input, LoadingSpinner, ErrorMessage } from '@/components/ui'
import { Plus, Search, Users } from 'lucide-react'
import { 
  GroupCard, 
  CreateGroupDialog, 
  GroupDetailsDialog,
  InviteMemberDialog 
} from '@/components/groups'
import type { Group } from '@/types'

export default function Groups() {
  const { isLoading: authLoading } = useAuth()
  const { data: groups = [], isLoading: groupsLoading, error: groupsError } = useGroups()
  
  // Dialog states
  const [showCreateDialog, setShowCreateDialog] = useState(false)
  const [showDetailsDialog, setShowDetailsDialog] = useState(false)
  const [showInviteDialog, setShowInviteDialog] = useState(false)
  const [selectedGroup, setSelectedGroup] = useState<Group | null>(null)

  // Search and filter state
  const [searchTerm, setSearchTerm] = useState('')
  // const [filterBy, setFilterBy] = useState<'all' | 'created' | 'member'>('all')

  const isLoading = authLoading || groupsLoading

  // Filter groups based on search and filter criteria
  const filteredGroups = groups.filter(group => {
    const matchesSearch = group.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (group.description?.toLowerCase().includes(searchTerm.toLowerCase()) ?? false)
    
    if (!matchesSearch) return false

    // Note: We would need user context to properly filter by creator/member status
    // For now, we'll show all groups since the hook already filters to user's groups
    return true
  })

  const handleViewDetails = (group: Group) => {
    setSelectedGroup(group)
    setShowDetailsDialog(true)
  }

  const handleInviteToGroup = (group: Group) => {
    setSelectedGroup(group)
    setShowInviteDialog(true)
  }

  const handleCreateSuccess = () => {
    // Group creation successful, dialog will close automatically
    // Groups list will be updated via React Query cache invalidation
  }

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <LoadingSpinner size="large" />
        <span className="ml-3 text-sm text-slate-500">Loading groups...</span>
      </div>
    )
  }

  const pageHeader = (action?: React.ReactNode) => (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="page-title">Groups</h1>
        <p className="page-description">
          Create and manage groups for shared subscriptions
        </p>
      </div>
      {action}
    </div>
  )

  if (groupsError) {
    return (
      <div className="space-y-6">
        {pageHeader()}
        <div className="panel px-6 py-12">
          <ErrorMessage
            message="Failed to load groups"
            onRetry={() => window.location.reload()}
          />
        </div>
      </div>
    )
  }

  const recentCount = groups.filter(g => new Date(g.created_at) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)).length

  return (
    <div className="space-y-6">
      {/* Header */}
      {pageHeader(
        <Button onClick={() => setShowCreateDialog(true)} className="self-start sm:self-auto">
          <Plus />
          Create Group
        </Button>
      )}

      {/* Quick Stats */}
      {groups.length > 0 && (
        <section
          aria-label="Group summary"
          className="grid grid-cols-3 gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200 shadow-xs"
        >
          <div className="flex flex-col justify-between bg-white px-4 py-3 sm:px-5 sm:py-4">
            <p className="text-xs font-medium text-slate-500 sm:text-[13px]">Total Groups</p>
            <p className="mt-1 text-xl font-semibold tabular-nums text-slate-900 sm:text-2xl">{groups.length}</p>
          </div>
          <div className="flex flex-col justify-between bg-white px-4 py-3 sm:px-5 sm:py-4">
            <p className="text-xs font-medium text-slate-500 sm:text-[13px]">Active</p>
            <p className="mt-1 text-xl font-semibold tabular-nums text-slate-900 sm:text-2xl">{groups.length}</p>
          </div>
          <div className="flex flex-col justify-between bg-white px-4 py-3 sm:px-5 sm:py-4">
            <p className="text-xs font-medium text-slate-500 sm:text-[13px]">Recent Activity</p>
            <p className="mt-1 flex items-baseline gap-1.5 text-xl font-semibold tabular-nums text-slate-900 sm:text-2xl">
              {recentCount}
              <span className="text-xs font-normal text-slate-500">this week</span>
            </p>
          </div>
        </section>
      )}

      {/* Search and Filter */}
      {groups.length > 0 && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {/* Search */}
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              type="text"
              placeholder="Search groups..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9"
              aria-label="Search groups"
            />
          </div>

          {/* Results count */}
          <div className="text-[13px] tabular-nums text-slate-500">
            {filteredGroups.length} of {groups.length} groups
          </div>
        </div>
      )}

      {/* Groups Grid */}
      {filteredGroups.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredGroups.map((group) => (
            <GroupCard
              key={group.id}
              group={group}
              onViewDetails={handleViewDetails}
              onInvite={handleInviteToGroup}
            />
          ))}
        </div>
      ) : groups.length > 0 ? (
        /* No results from search/filter */
        <div className="panel px-6 py-12 text-center">
          <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-500">
            <Search className="h-5 w-5" />
          </div>
          <h3 className="text-base font-semibold text-slate-900">No groups found</h3>
          <p className="mt-1 text-sm text-slate-500">
            No groups match your search criteria. Try adjusting your search terms.
          </p>
          <Button variant="outline" onClick={() => setSearchTerm('')} className="mt-5">
            Clear Search
          </Button>
        </div>
      ) : (
        /* Empty state - no groups at all */
        <div className="panel">
          <div className="panel-header">
            <h2 className="panel-title">My Groups</h2>
          </div>
          <div className="px-6 py-14 text-center">
            <div className="mx-auto mb-4 flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-500 shadow-xs">
              <Users className="h-5 w-5" />
            </div>
            <h3 className="text-base font-semibold text-slate-900">No groups yet</h3>
            <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
              Create your first group to start sharing subscription costs with family,
              friends, or roommates. All group members have equal access to manage shared subscriptions.
            </p>
            <div className="mt-6 flex justify-center">
              <Button onClick={() => setShowCreateDialog(true)}>
                <Plus />
                Create First Group
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Dialogs */}
      <CreateGroupDialog
        isOpen={showCreateDialog}
        onClose={() => setShowCreateDialog(false)}
        onSuccess={handleCreateSuccess}
      />

      <GroupDetailsDialog
        isOpen={showDetailsDialog}
        onClose={() => setShowDetailsDialog(false)}
        groupId={selectedGroup?.id || null}
      />

      <InviteMemberDialog
        isOpen={showInviteDialog}
        onClose={() => setShowInviteDialog(false)}
        group={selectedGroup}
      />
    </div>
  )
}
