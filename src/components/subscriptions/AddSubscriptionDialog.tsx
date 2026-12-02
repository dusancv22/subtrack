import { useState } from 'react'
import { SubscriptionForm, type SubscriptionFormData } from './SubscriptionForm'
import { useCreateSubscription } from '@/hooks/useSubscriptions'
import { toastSuccess, toastError } from '@/hooks'
import { parseSupabaseError } from '@/utils'
import { cn } from '@/utils'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'

export interface AddSubscriptionDialogProps {
  isOpen: boolean
  onClose: () => void
  onSuccess?: () => void
  defaultGroupId?: string | null
  className?: string
}

export function AddSubscriptionDialog({
  isOpen,
  onClose,
  onSuccess,
  defaultGroupId,
  className,
}: AddSubscriptionDialogProps) {
  const [error, setError] = useState<string | null>(null)
  const createSubscription = useCreateSubscription()

  // This component stays mounted while closed, so drop a previous error whenever
  // the dialog opens or closes, whichever way isOpen changed
  const [wasOpen, setWasOpen] = useState(isOpen)
  if (isOpen !== wasOpen) {
    setWasOpen(isOpen)
    setError(null)
  }

  const handleSubmit = async (formData: SubscriptionFormData) => {
    try {
      setError(null)
      
      const subscriptionData = {
        name: formData.name,
        description: formData.description || undefined,
        cost: formData.cost,
        currency: formData.currency,
        billing_cycle: formData.billing_cycle,
        next_billing_date: formData.next_billing_date,
        category: formData.category || undefined,
        group_id: formData.group_id || undefined,
        payment_method_id: formData.payment_method_id || undefined,
      }

      await createSubscription.mutateAsync(subscriptionData)
      
      // Show success toast notification
      toastSuccess({
        title: "Subscription created",
        description: `Successfully created subscription for ${formData.name}`,
      })
      
      onSuccess?.()
      onClose()
      
    } catch (err: any) {
      const { message } = parseSupabaseError(err)
      setError(message)
      
      // Show error toast notification
      toastError({
        title: "Failed to create subscription",
        description: message,
      })
    }
  }

  const handleCancel = () => {
    setError(null)
    onClose()
  }

  if (!isOpen) return null

  return (
    <Dialog open={isOpen} onOpenChange={() => !createSubscription.isPending && handleCancel()}>
      <DialogContent className={cn('max-w-2xl max-h-[90vh] overflow-y-auto', className)}>
        <DialogHeader>
          <DialogTitle>Add New Subscription</DialogTitle>
          <DialogDescription>
            Create a new subscription to track your recurring payments.
          </DialogDescription>
        </DialogHeader>
        
        <div className="mt-1">
          <SubscriptionForm
            initialData={defaultGroupId ? { group_id: defaultGroupId } : undefined}
            onSubmit={handleSubmit}
            onCancel={handleCancel}
            isLoading={createSubscription.isPending}
            error={error}
            mode="create"
            submitLabel="Create Subscription"
          />
        </div>
      </DialogContent>
    </Dialog>
  )
}

// Hook for managing dialog state
export function useAddSubscriptionDialog(defaultGroupId?: string | null) {
  const [isOpen, setIsOpen] = useState(false)

  const open = () => setIsOpen(true)
  const close = () => setIsOpen(false)

  const dialog = (
    <AddSubscriptionDialog
      isOpen={isOpen}
      onClose={close}
      onSuccess={close}
      defaultGroupId={defaultGroupId}
    />
  )

  return {
    isOpen,
    open,
    close,
    dialog,
  }
}