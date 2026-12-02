import { useState } from 'react'
import { useCreateGroup } from '@/hooks/useGroups'
import { LoadingSpinner, Button, Input, Label } from '@/components/ui'
import type { CreateGroupForm } from '@/types'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'

interface CreateGroupDialogProps {
  isOpen: boolean
  onClose: () => void
  onSuccess?: (group: any) => void
}

export function CreateGroupDialog({ isOpen, onClose, onSuccess }: CreateGroupDialogProps) {
  const [formData, setFormData] = useState<CreateGroupForm>({
    name: '',
    description: '',
  })
  const [errors, setErrors] = useState<Partial<CreateGroupForm>>({})

  const createGroupMutation = useCreateGroup()

  const validateForm = (): boolean => {
    const newErrors: Partial<CreateGroupForm> = {}

    if (!formData.name.trim()) {
      newErrors.name = 'Group name is required'
    } else if (formData.name.trim().length < 2) {
      newErrors.name = 'Group name must be at least 2 characters'
    } else if (formData.name.trim().length > 50) {
      newErrors.name = 'Group name must be less than 50 characters'
    }

    if (formData.description && formData.description.length > 200) {
      newErrors.description = 'Description must be less than 200 characters'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!validateForm()) {
      return
    }

    try {
      const newGroup = await createGroupMutation.mutateAsync({
        name: formData.name.trim(),
        description: formData.description?.trim() || undefined,
      })

      // Reset form
      setFormData({ name: '', description: '' })
      setErrors({})
      
      // Call success callback
      onSuccess?.(newGroup)
      
      // Close dialog
      onClose()
    } catch (error: any) {
      // Handle specific error cases
      if (error.message?.includes('duplicate')) {
        setErrors({ name: 'A group with this name already exists' })
      } else {
        setErrors({ name: error.message || 'Failed to create group' })
      }
    }
  }

  const handleClose = () => {
    if (createGroupMutation.isPending) {
      return // Prevent closing while creating
    }
    
    setFormData({ name: '', description: '' })
    setErrors({})
    onClose()
  }

  if (!isOpen) return null

  return (
    <Dialog open={isOpen} onOpenChange={() => !createGroupMutation.isPending && handleClose()}>
      <DialogContent className="sm:max-w-lg">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Create New Group</DialogTitle>
            <DialogDescription>
              Create a group to share subscription costs with family, friends, or roommates.
            </DialogDescription>
          </DialogHeader>

          <div className="py-4 space-y-4">
            {/* Group Name */}
            <div className="space-y-2">
              <Label htmlFor="group-name">Group Name *</Label>
              <Input
                id="group-name"
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Enter group name"
                maxLength={50}
                disabled={createGroupMutation.isPending}
                className={errors.name ? 'border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/20' : ''}
              />
              {errors.name && (
                <p className="text-xs text-red-600">{errors.name}</p>
              )}
              <p className="text-xs tabular-nums text-slate-500">
                {formData.name.length}/50 characters
              </p>
            </div>

            {/* Description */}
            <div className="space-y-2">
              <Label htmlFor="group-description">Description (Optional)</Label>
              <textarea
                id="group-description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={3}
                className={`w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 shadow-xs transition-[border-color,box-shadow] placeholder:text-slate-400 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/20 ${
                  errors.description ? 'border-red-500' : 'border-input hover:border-slate-400'
                }`}
                placeholder="Describe the purpose of this group (optional)"
                maxLength={200}
                disabled={createGroupMutation.isPending}
              />
              {errors.description && (
                <p className="text-xs text-red-600">{errors.description}</p>
              )}
              <p className="text-xs tabular-nums text-slate-500">
                {formData.description?.length || 0}/200 characters
              </p>
            </div>

            {/* Error Message */}
            {createGroupMutation.error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3">
                <p className="text-sm text-red-800">
                  {createGroupMutation.error.message || 'Failed to create group'}
                </p>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={createGroupMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={createGroupMutation.isPending || !formData.name.trim()}
            >
              {createGroupMutation.isPending ? (
                <>
                  <LoadingSpinner size="small" className="mr-2" />
                  Creating...
                </>
              ) : (
                'Create Group'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}