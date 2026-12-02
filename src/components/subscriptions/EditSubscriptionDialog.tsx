import { useState, useEffect } from 'react'
import { SubscriptionForm, type SubscriptionFormData } from './SubscriptionForm'
import { useUpdateSubscription } from '@/hooks/useSubscriptions'
import { toastSuccess, toastError } from '@/hooks'
import { parseSupabaseError } from '@/utils'
import { cn } from '@/utils'
import type { Subscription } from '@/types'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'

export interface EditSubscriptionDialogProps {
  isOpen: boolean
  onClose: () => void
  onSuccess?: () => void
  subscription: Subscription | null
  className?: string
}

export function EditSubscriptionDialog({
  isOpen,
  onClose,
  onSuccess,
  subscription,
  className,
}: EditSubscriptionDialogProps) {
  const [error, setError] = useState<string | null>(null)
  const updateSubscription = useUpdateSubscription()

  // Reset error when dialog opens/closes or subscription changes
  useEffect(() => {
    if (isOpen && subscription) {
      setError(null)
    }
  }, [isOpen, subscription])

  const handleSubmit = async (formData: SubscriptionFormData) => {
    if (!subscription) return

    try {
      setError(null)
      
      const updates = {
        name: formData.name,
        description: formData.description || undefined,
        cost: formData.cost,
        currency: formData.currency,
        billing_cycle: formData.billing_cycle,
        next_billing_date: formData.next_billing_date,
        category: formData.category || undefined,
        // Note: group_id changes might require special handling depending on business rules
        // For now, we'll allow it but this could be restricted
      }

      await updateSubscription.mutateAsync({
        id: subscription.id,
        updates,
      })
      
      // Show success toast notification
      toastSuccess({
        title: "Subscription updated",
        description: `Successfully updated subscription for ${formData.name}`,
      })
      
      onSuccess?.()
      onClose()
      
    } catch (err: any) {
      const { message } = parseSupabaseError(err)
      setError(message)
      
      // Show error toast notification
      toastError({
        title: "Failed to update subscription",
        description: message,
      })
    }
  }

  const handleCancel = () => {
    setError(null)
    onClose()
  }

  if (!isOpen || !subscription) return null

  // Convert subscription to form data
  const initialFormData: Partial<SubscriptionFormData> = {
    name: subscription.name,
    description: subscription.description || undefined,
    cost: subscription.cost,
    currency: subscription.currency,
    billing_cycle: subscription.billing_cycle,
    next_billing_date: subscription.next_billing_date,
    category: subscription.category || undefined,
    group_id: subscription.group_id,
  }

  return (
    <Dialog open={isOpen && !!subscription} onOpenChange={() => !updateSubscription.isPending && handleCancel()}>
      <DialogContent className={cn('max-w-2xl max-h-[90vh] overflow-y-auto', className)}>
        <DialogHeader>
          <DialogTitle>Edit Subscription</DialogTitle>
          <DialogDescription>
            {subscription.name}
          </DialogDescription>
        </DialogHeader>
        
        <div className="mt-1">
          <SubscriptionForm
            initialData={initialFormData}
            onSubmit={handleSubmit}
            onCancel={handleCancel}
            isLoading={updateSubscription.isPending}
            error={error}
            mode="edit"
            submitLabel="Save Changes"
          />
        </div>
      </DialogContent>
    </Dialog>
  )
}

// Hook for managing edit dialog state
export function useEditSubscriptionDialog() {
  const [isOpen, setIsOpen] = useState(false)
  const [subscription, setSubscription] = useState<Subscription | null>(null)

  const open = (sub: Subscription) => {
    setSubscription(sub)
    setIsOpen(true)
  }
  
  const close = () => {
    setIsOpen(false)
    setSubscription(null)
  }

  const dialog = (
    <EditSubscriptionDialog
      isOpen={isOpen}
      onClose={close}
      onSuccess={close}
      subscription={subscription}
    />
  )

  return {
    isOpen,
    subscription,
    open,
    close,
    dialog,
  }
}