import { useState } from 'react'
import { useDeleteSubscription } from '@/hooks/useSubscriptions'
import { useGroupContext } from '@/components/groups/GroupSelector'
import { toastSuccess, toastError } from '@/hooks'
import { LoadingSpinner, Button } from '@/components/ui'
import { formatCurrency, formatDate, parseSupabaseError, cn } from '@/utils'
import { AlertTriangle, Trash2, User, Users } from 'lucide-react'
import type { Subscription } from '@/types'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'

export interface DeleteSubscriptionDialogProps {
  isOpen: boolean
  onClose: () => void
  onSuccess?: () => void
  subscription: Subscription | null
  className?: string
}

export function DeleteSubscriptionDialog({
  isOpen,
  onClose,
  onSuccess,
  subscription,
  className,
}: DeleteSubscriptionDialogProps) {
  const [error, setError] = useState<string | null>(null)
  const deleteSubscription = useDeleteSubscription()
  const { contextName, contextIcon } = useGroupContext(subscription?.group_id || null)

  const handleConfirmDelete = async () => {
    if (!subscription) return

    try {
      setError(null)
      await deleteSubscription.mutateAsync(subscription.id)
      
      // Show success toast notification
      toastSuccess({
        title: "Subscription deleted",
        description: `Successfully deleted subscription for ${subscription.name}`,
      })
      
      onSuccess?.()
      onClose()
      
    } catch (err: any) {
      const { message } = parseSupabaseError(err)
      setError(message)
      
      // Show error toast notification  
      toastError({
        title: "Failed to delete subscription",
        description: message,
      })
    }
  }

  const handleCancel = () => {
    setError(null)
    onClose()
  }

  if (!isOpen || !subscription) return null

  return (
    <Dialog open={isOpen && !!subscription} onOpenChange={() => !deleteSubscription.isPending && handleCancel()}>
      <DialogContent className={cn('max-w-md', className)}>
        <DialogHeader>
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600 ring-1 ring-red-100">
              <Trash2 className="h-4 w-4" />
            </div>
            <div>
              <DialogTitle>Delete Subscription</DialogTitle>
              <DialogDescription>
                This action cannot be undone
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>
        
        <div className="space-y-4">
          {error && (
            <div className="flex gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3">
              <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0 text-red-600" />
              <div>
                <h3 className="text-sm font-medium text-red-900">Error</h3>
                <p className="mt-0.5 text-sm text-red-800">{error}</p>
              </div>
            </div>
          )}

          <p className="text-sm text-slate-600">
            Are you sure you want to delete this subscription? This action cannot be undone.
          </p>

          {/* Subscription Details */}
          <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
            <div className="flex items-start justify-between gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <h4 className="text-sm font-medium text-slate-900">{subscription.name}</h4>
                {subscription.description && (
                  <p className="mt-0.5 text-[13px] text-slate-500">
                    {subscription.description}
                  </p>
                )}
              </div>
              <div className="text-right">
                <div className="text-sm font-medium tabular-nums text-slate-900">
                  {formatCurrency(subscription.cost, subscription.currency)}
                </div>
                <div className="text-xs capitalize text-slate-500">
                  {subscription.billing_cycle}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-[13px] text-slate-600">
              <div className="flex items-center gap-1.5">
                {contextIcon === 'user' ? (
                  <User className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                ) : (
                  <Users className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                )}
                {contextName}
              </div>
              <div className="tabular-nums">
                Next: {formatDate(subscription.next_billing_date)}
              </div>
            </div>

            {subscription.category && (
              <div className="px-4 py-2.5 text-[13px] text-slate-600">
                Category: {subscription.category}
              </div>
            )}
          </div>

          <div className="flex gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3">
            <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0 text-amber-600" />
            <div>
              <h4 className="text-sm font-medium text-amber-900">
                Data Loss Warning
              </h4>
              <p className="mt-0.5 text-[13px] text-amber-800">
                All subscription history and associated data will be permanently removed.
              </p>
            </div>
          </div>
        </div>

        <DialogFooter className="mt-2">
          <Button
            variant="outline"
            onClick={handleCancel}
            disabled={deleteSubscription.isPending}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={handleConfirmDelete}
            disabled={deleteSubscription.isPending}
          >
            {deleteSubscription.isPending && <LoadingSpinner size="small" className="mr-2" />}
            Delete Subscription
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// Hook for managing delete dialog state
export function useDeleteSubscriptionDialog() {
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
    <DeleteSubscriptionDialog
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