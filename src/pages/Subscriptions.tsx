import { useState, useMemo } from 'react'
import { useAuth } from '@/hooks/use-auth'
import { useSubscriptions } from '@/hooks/useSubscriptions'
import { useGroups } from '@/hooks/useGroups'
import { Button, LoadingSpinner } from '@/components/ui'
import { CreditCard, Plus, User, Users } from 'lucide-react'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui'
import { GroupSelector, useGroupContext } from '@/components/groups/GroupSelector'
import { SubscriptionTable } from '@/components/subscriptions/SubscriptionTable'
import { useAddSubscriptionDialog } from '@/components/subscriptions/AddSubscriptionDialog'
import { useEditSubscriptionDialog } from '@/components/subscriptions/EditSubscriptionDialog'
import { useDeleteSubscriptionDialog } from '@/components/subscriptions/DeleteSubscriptionDialog'
import { cn } from '@/utils'

export default function Subscriptions() {
  const [activeTab, setActiveTab] = useState<'personal' | 'groups'>('personal')
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null)
  
  const { isLoading: authLoading, fullName } = useAuth()
  const { data: groups = [] } = useGroups()
  
  // Data fetching based on current context
  const { 
    data: personalSubscriptions = [], 
    isLoading: personalLoading,
    error: personalError 
  } = useSubscriptions(undefined) // undefined = personal subscriptions
  
  const { 
    data: groupSubscriptions = [], 
    isLoading: groupLoading,
    error: groupError 
  } = useSubscriptions(selectedGroupId || undefined)

  // Dialog hooks
  const addDialog = useAddSubscriptionDialog(
    activeTab === 'personal' ? null : selectedGroupId
  )
  const editDialog = useEditSubscriptionDialog()
  const deleteDialog = useDeleteSubscriptionDialog()

  // Group context information
  const { contextName, contextIcon } = useGroupContext(
    activeTab === 'personal' ? null : selectedGroupId
  )

  // Current subscriptions based on active tab
  const currentSubscriptions = useMemo(() => {
    return activeTab === 'personal' ? personalSubscriptions : groupSubscriptions
  }, [activeTab, personalSubscriptions, groupSubscriptions])

  const currentLoading = useMemo(() => {
    return activeTab === 'personal' ? personalLoading : groupLoading
  }, [activeTab, personalLoading, groupLoading])

  const currentError = useMemo(() => {
    return activeTab === 'personal' ? personalError : groupError
  }, [activeTab, personalError, groupError])

  // Tab data for rendering
  const personalTabLabel = `My Subscriptions (${personalSubscriptions.length})`
  const groupTabLabel = `Joint Subscriptions (${groupSubscriptions.length})`

  // Loading state
  if (authLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="large" />
      </div>
    )
  }

  // Handle add subscription
  const handleAddSubscription = () => {
    addDialog.open()
  }

  // Handle tab change
  const handleTabChange = (value: string) => {
    setActiveTab(value as 'personal' | 'groups')
    
    // Reset group selection when switching to personal
    if (value === 'personal') {
      setSelectedGroupId(null)
    }
  }

  // Handle group selection for joint subscriptions
  const handleGroupSelection = (groupId: string | null) => {
    setSelectedGroupId(groupId)
  }

  // Determine what to show for empty states and buttons
  const isPersonalContext = activeTab === 'personal'
  const isGroupContext = activeTab === 'groups' && selectedGroupId
  const needsGroupSelection = activeTab === 'groups' && !selectedGroupId

  // Empty state configurations
  const getEmptyStateConfig = () => {
    if (isPersonalContext) {
      return {
        title: 'No personal subscriptions yet',
        description: 'Add your first personal subscription to start tracking your recurring expenses.',
        icon: <CreditCard />,
        action: (
          <Button onClick={handleAddSubscription}>
            <Plus />
            Add Personal Subscription
          </Button>
        ),
      }
    }

    if (needsGroupSelection) {
      return {
        title: 'Select a group to view subscriptions',
        description: 'Choose a group from the dropdown above to view and manage shared subscriptions.',
        icon: <Users />,
        action: groups.length === 0 ? (
          <Button>
            Create Your First Group
          </Button>
        ) : undefined,
      }
    }

    if (isGroupContext) {
      return {
        title: `No subscriptions in ${contextName}`,
        description: 'Add your first shared subscription to start tracking group expenses.',
        icon: <Users />,
        action: (
          <Button onClick={handleAddSubscription}>
            <Plus />
            Add Group Subscription
          </Button>
        ),
      }
    }

    return {
      title: 'No subscriptions found',
      description: 'Get started by adding your first subscription.',
      icon: <CreditCard />,
    }
  }

  const emptyStateConfig = getEmptyStateConfig()

  // `useGroupContext` names the icon ('user' | 'users'); render the matching lucide icon.
  const ContextIcon = contextIcon === 'user' ? User : Users

  const dueThisWeekCount = currentSubscriptions.filter(sub => {
    const daysUntil = Math.ceil(
      (new Date(sub.next_billing_date).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
    )
    return daysUntil >= 0 && daysUntil <= 7
  }).length

  const overdueCount = currentSubscriptions.filter(sub => {
    const daysUntil = Math.ceil(
      (new Date(sub.next_billing_date).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
    )
    return daysUntil < 0
  }).length

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="page-title">Subscriptions</h1>
          <p className="page-description">
            {fullName
              ? `Manage ${fullName.split(' ')[0]}'s subscriptions`
              : 'Manage your personal and shared subscriptions'
            }
          </p>
        </div>
        <Button
          onClick={handleAddSubscription}
          disabled={needsGroupSelection}
          className="self-start sm:self-auto"
        >
          <Plus />
          Add Subscription
        </Button>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={handleTabChange}>
        <TabsList>
          <TabsTrigger value="personal">{personalTabLabel}</TabsTrigger>
          <TabsTrigger value="groups">{groupTabLabel}</TabsTrigger>
        </TabsList>

        <TabsContent value="personal">
          {/* Personal tab content will be rendered below */}
        </TabsContent>

        <TabsContent value="groups">
          {/* Group tab content will be rendered below */}
        </TabsContent>
      </Tabs>

      {/* Group Selection for Joint Subscriptions */}
      {activeTab === 'groups' && (
        <div className="panel p-4 sm:p-5">
          <div className="max-w-sm">
            <GroupSelector
              value={selectedGroupId}
              onChange={handleGroupSelection}
              includePersonal={false}
              label="Select Group"
              placeholder="Choose a group to view subscriptions"
              helpText="Select which group's subscriptions you want to view and manage"
            />
          </div>
        </div>
      )}

      {/* Content Area */}
      <div className="space-y-4">
        {/* Context Indicator */}
        {(isPersonalContext || isGroupContext) && (
          <div className="flex items-center gap-2 text-[13px] text-slate-500">
            <ContextIcon className="h-4 w-4 text-slate-400" aria-hidden="true" />
            <span>Viewing: <span className="font-medium text-slate-900">{contextName}</span> subscriptions</span>
          </div>
        )}

        {/* Subscription Stats Summary */}
        {currentSubscriptions.length > 0 && !needsGroupSelection && (
          <section
            aria-label={`${contextName} Summary`}
            className="grid grid-cols-3 gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200 shadow-xs"
          >
            <div className="flex flex-col justify-between bg-white px-4 py-3 sm:px-5">
              <div className="text-xs font-medium text-slate-500 sm:text-[13px]">Active Subscriptions</div>
              <div className="mt-1 text-xl font-semibold tabular-nums text-slate-900">
                {currentSubscriptions.length}
              </div>
            </div>
            <div className="flex flex-col justify-between bg-white px-4 py-3 sm:px-5">
              <div className="text-xs font-medium text-slate-500 sm:text-[13px]">Due This Week</div>
              <div className={cn(
                'mt-1 flex items-center gap-2 text-xl font-semibold tabular-nums',
                dueThisWeekCount > 0 ? 'text-amber-700' : 'text-slate-900'
              )}>
                {dueThisWeekCount}
              </div>
            </div>
            <div className="flex flex-col justify-between bg-white px-4 py-3 sm:px-5">
              <div className="text-xs font-medium text-slate-500 sm:text-[13px]">Overdue</div>
              <div className={cn(
                'mt-1 text-xl font-semibold tabular-nums',
                overdueCount > 0 ? 'text-red-700' : 'text-slate-900'
              )}>
                {overdueCount}
              </div>
            </div>
          </section>
        )}

        {/* Subscriptions Table */}
        {!needsGroupSelection && (
          <SubscriptionTable
            subscriptions={currentSubscriptions}
            isLoading={currentLoading}
            error={currentError?.message || null}
            onEdit={editDialog.open}
            onDelete={deleteDialog.open}
            emptyStateTitle={emptyStateConfig.title}
            emptyStateDescription={emptyStateConfig.description}
            emptyStateAction={emptyStateConfig.action}
          />
        )}

        {/* Group Selection Required */}
        {needsGroupSelection && (
          <div className="panel px-6 py-14 text-center">
            <div className="mx-auto mb-4 flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-500 shadow-xs [&_svg]:h-5 [&_svg]:w-5">
              {emptyStateConfig.icon}
            </div>
            <h3 className="text-base font-semibold text-slate-900">
              {emptyStateConfig.title}
            </h3>
            <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">
              {emptyStateConfig.description}
            </p>
            {emptyStateConfig.action && (
              <div className="mt-5">
                {emptyStateConfig.action}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Dialogs */}
      {addDialog.dialog}
      {editDialog.dialog}
      {deleteDialog.dialog}
    </div>
  )
}
