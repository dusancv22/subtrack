import { useState } from 'react'
import { useInviteMemberToGroup } from '@/hooks/useGroups'
import { LoadingSpinner, Button, Input, Label } from '@/components/ui'
import type { InviteMemberForm, Group } from '@/types'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'

interface InviteMemberDialogProps {
  isOpen: boolean
  onClose: () => void
  group: Group | null
  onSuccess?: () => void
}

export function InviteMemberDialog({ isOpen, onClose, group, onSuccess }: InviteMemberDialogProps) {
  const [formData, setFormData] = useState<InviteMemberForm>({
    email: '',
  })
  const [errors, setErrors] = useState<Partial<InviteMemberForm>>({})
  const [successMessage, setSuccessMessage] = useState('')

  const inviteMemberMutation = useInviteMemberToGroup()

  const validateEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    return emailRegex.test(email)
  }

  const validateForm = (): boolean => {
    const newErrors: Partial<InviteMemberForm> = {}

    if (!formData.email.trim()) {
      newErrors.email = 'Email address is required'
    } else if (!validateEmail(formData.email.trim())) {
      newErrors.email = 'Please enter a valid email address'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!group || !validateForm()) {
      return
    }

    try {
      await inviteMemberMutation.mutateAsync({
        groupId: group.id,
        email: formData.email.trim().toLowerCase(),
      })

      // Show success message
      setSuccessMessage(`Added ${formData.email.trim()} to ${group.name}`)
      
      // Reset form
      setFormData({ email: '' })
      setErrors({})
      
      // Call success callback
      onSuccess?.()
      
      // Close dialog after a brief delay to show success message
      setTimeout(() => {
        setSuccessMessage('')
        onClose()
      }, 2000)
    } catch (error: any) {
      // Handle specific error cases
      setErrors({ email: error.message || 'Failed to add member' })
    }
  }

  const handleClose = () => {
    if (inviteMemberMutation.isPending) {
      return // Prevent closing while sending invitation
    }
    
    setFormData({ email: '' })
    setErrors({})
    setSuccessMessage('')
    onClose()
  }

  if (!isOpen || !group) return null

  return (
    <Dialog open={isOpen && !!group} onOpenChange={() => !inviteMemberMutation.isPending && handleClose()}>
      <DialogContent className="sm:max-w-lg">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Invite Member to {group.name}</DialogTitle>
            <DialogDescription>
              Invite someone to join "{group.name}" by entering their email address. They must already have a SubTrack account.
            </DialogDescription>
          </DialogHeader>

          <div className="py-4 space-y-4">
            {/* Success Message */}
            {successMessage && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3">
                <div className="flex">
                  <svg className="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald-600" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  <p className="ml-2 text-sm text-emerald-800">{successMessage}</p>
                </div>
              </div>
            )}

            {/* Email */}
            <div className="space-y-2">
              <Label htmlFor="member-email">Email Address *</Label>
              <Input
                id="member-email"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="Enter email address"
                disabled={inviteMemberMutation.isPending || !!successMessage}
                className={errors.email ? 'border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/20' : ''}
              />
              {errors.email && (
                <p className="text-xs text-red-600">{errors.email}</p>
              )}
              <p className="text-xs text-gray-500">
                The user must already have a SubTrack account to join the group.
              </p>
            </div>

            {/* Additional Info */}
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
              <div className="flex">
                <svg className="mt-0.5 h-4 w-4 flex-shrink-0 text-slate-400" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                </svg>
                <div className="ml-3">
                  <p className="text-[13px] text-slate-600">
                    <strong className="font-medium text-slate-900">Group Permissions:</strong> All group members can view and manage shared subscriptions equally. Only you, as the creator, can add members and delete the group.
                  </p>
                </div>
              </div>
            </div>

            {/* Error Message */}
            {inviteMemberMutation.error && !errors.email && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3">
                <p className="text-sm text-red-800">
                  {inviteMemberMutation.error.message || 'Failed to add member'}
                </p>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={inviteMemberMutation.isPending}
            >
              {successMessage ? 'Close' : 'Cancel'}
            </Button>
            <Button
              type="submit"
              disabled={inviteMemberMutation.isPending || !formData.email.trim() || !!successMessage}
            >
              {inviteMemberMutation.isPending ? (
                <>
                  <LoadingSpinner size="small" className="mr-2" />
                  Adding...
                </>
              ) : successMessage ? (
                'Member Added'
              ) : (
                'Add Member'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}