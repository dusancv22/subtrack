import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui'
import { LoadingSpinner } from '@/components/ui'
import { useGroupsWithMemberCount } from '@/hooks/useGroups'
import { User, Users } from 'lucide-react'
import type { Group } from '@/types'

export interface GroupSelectorProps {
  value?: string | null
  onChange: (groupId: string | null) => void
  placeholder?: string
  includePersonal?: boolean
  disabled?: boolean
  error?: boolean
  helpText?: string
  label?: string
  required?: boolean
}

export function GroupSelector({
  value,
  onChange,
  placeholder = 'Select subscription context',
  includePersonal = true,
  disabled = false,
  error = false,
  helpText,
  label,
  required = false,
}: GroupSelectorProps) {
  const { data: groups = [], isLoading, error: groupsError } = useGroupsWithMemberCount()

  const handleChange = (selectedValue: string) => {
    onChange(selectedValue === 'personal' ? null : selectedValue)
  }

  if (isLoading) {
    return (
      <div className="w-full">
        {label && (
          <label className="mb-1.5 block text-[13px] font-medium text-slate-700">
            {label}
            {required && <span className="ml-0.5 text-red-600">*</span>}
          </label>
        )}
        <div className="flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3">
          <LoadingSpinner size="small" />
          <span className="text-sm text-slate-500">Loading groups...</span>
        </div>
      </div>
    )
  }

  if (groupsError) {
    return (
      <div className="w-full">
        {label && (
          <label className="mb-1.5 block text-[13px] font-medium text-slate-700">
            {label}
            {required && <span className="ml-0.5 text-red-600">*</span>}
          </label>
        )}
        <div className="flex h-9 items-center rounded-lg border border-red-200 bg-red-50 px-3">
          <span className="text-sm text-red-700">Error loading groups</span>
        </div>
      </div>
    )
  }

  const hasNoOptions = !includePersonal && groups.length === 0

  if (hasNoOptions) {
    return (
      <div className="w-full">
        {label && (
          <label className="mb-1.5 block text-[13px] font-medium text-slate-700">
            {label}
            {required && <span className="ml-0.5 text-red-600">*</span>}
          </label>
        )}
        <div className="flex h-9 items-center rounded-lg border border-slate-200 bg-slate-50 px-3">
          <span className="text-sm text-slate-500">No groups available</span>
        </div>
        {helpText && (
          <p className="mt-1.5 text-xs text-slate-500">
            Create a group first to add shared subscriptions
          </p>
        )}
      </div>
    )
  }

  return (
    <div className="w-full">
      {label && (
        <label className="mb-1.5 block text-[13px] font-medium text-slate-700">
          {label}
          {required && <span className="ml-0.5 text-red-600">*</span>}
        </label>
      )}
      <Select value={value === null ? 'personal' : (value || '')} onValueChange={handleChange} disabled={disabled}>
        <SelectTrigger className={error ? 'border-red-500' : ''}>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {includePersonal && (
            <SelectItem value="personal">
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-slate-400" />
                <span>Personal Subscription</span>
              </div>
            </SelectItem>
          )}
          {groups.map((group: Group & { member_count?: number }) => (
            <SelectItem key={group.id} value={group.id}>
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-slate-400" />
                <span>{group.name}{group.member_count ? ` (${group.member_count} members)` : ''}</span>
              </div>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {helpText && (
        <p className={`mt-1.5 text-xs ${error ? 'text-red-600' : 'text-slate-500'}`}>
          {helpText}
        </p>
      )}
    </div>
  )
}

// Context-aware hook that provides the current group information
export function useGroupContext(groupId: string | null) {
  const { data: groups = [] } = useGroupsWithMemberCount()
  
  const currentGroup = groupId ? groups.find(g => g.id === groupId) : null
  const isPersonal = !groupId
  const isGroup = !!groupId && !!currentGroup
  
  return {
    currentGroup,
    isPersonal,
    isGroup,
    contextName: isPersonal ? 'Personal' : currentGroup?.name || 'Unknown Group',
    contextIcon: isPersonal ? 'user' : 'users',
    memberCount: currentGroup?.member_count || 0,
  }
}