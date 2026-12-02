import { useState } from 'react'
import { Plus, CreditCard, AlertTriangle } from 'lucide-react'
import { PaymentMethodCard } from './PaymentMethodCard'
import { PaymentMethodForm } from './PaymentMethodForm'
import { AffectedSubscriptionsDialog } from './AffectedSubscriptionsDialog'
import {
  Button,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  LoadingSpinner,
  ErrorMessage,
  Card,
  CardContent,
} from '@/components/ui'
import {
  usePaymentMethodsWithUsage,
  useCreatePaymentMethod,
  useUpdatePaymentMethod,
  useDeletePaymentMethod,
  useSetDefaultPaymentMethod,
  useAffectedSubscriptions
} from '@/hooks/usePaymentMethods'
import { toastSuccess, toastError } from '@/hooks'
import { parseSupabaseError } from '@/utils'
import { cn } from '@/lib/utils'
import type {
  PaymentMethodWithUsage,
  PaymentMethodFormData
} from '@/types/payment-method'

export interface PaymentMethodsListProps {
  className?: string
  onPaymentMethodAdded?: () => void
}

interface DialogState {
  type: 'add' | 'edit' | 'delete' | 'view-subscriptions' | null
  paymentMethod?: PaymentMethodWithUsage | null
}

export function PaymentMethodsList({
  className,
  onPaymentMethodAdded
}: PaymentMethodsListProps) {
  const [dialogState, setDialogState] = useState<DialogState>({ type: null })
  
  // Queries
  const {
    data: paymentMethods = [],
    isLoading,
    error,
    refetch
  } = usePaymentMethodsWithUsage()
  
  const {
    data: affectedSubscriptions = [],
    isLoading: isLoadingSubscriptions
  } = useAffectedSubscriptions(dialogState.paymentMethod?.id)

  // Mutations
  const createPaymentMethod = useCreatePaymentMethod()
  const updatePaymentMethod = useUpdatePaymentMethod()
  const deletePaymentMethod = useDeletePaymentMethod()
  const setDefaultPaymentMethod = useSetDefaultPaymentMethod()

  const handleOpenAddDialog = () => {
    setDialogState({ type: 'add' })
  }

  const handleOpenEditDialog = (paymentMethod: PaymentMethodWithUsage) => {
    setDialogState({ type: 'edit', paymentMethod })
  }

  const handleOpenDeleteDialog = (paymentMethod: PaymentMethodWithUsage) => {
    setDialogState({ type: 'delete', paymentMethod })
  }

  const handleOpenViewSubscriptionsDialog = (paymentMethod: PaymentMethodWithUsage) => {
    setDialogState({ type: 'view-subscriptions', paymentMethod })
  }

  const handleSetDefault = async (paymentMethod: PaymentMethodWithUsage) => {
    if (paymentMethod.is_default) return

    try {
      await setDefaultPaymentMethod.mutateAsync(paymentMethod.id)
      toastSuccess({
        title: 'Default payment method updated',
        description: `${paymentMethod.name} is now your default payment method`,
      })
    } catch (err: any) {
      const { message } = parseSupabaseError(err)
      toastError({
        title: 'Failed to set default payment method',
        description: message,
      })
    }
  }

  const handleCloseDialog = () => {
    setDialogState({ type: null, paymentMethod: null })
  }

  const handleCreateSubmit = async (formData: PaymentMethodFormData) => {
    try {
      await createPaymentMethod.mutateAsync(formData)
      
      toastSuccess({
        title: 'Payment method added',
        description: `Successfully added ${formData.name}`,
      })
      
      handleCloseDialog()
      onPaymentMethodAdded?.()
      
    } catch (err: any) {
      const { message } = parseSupabaseError(err)
      toastError({
        title: 'Failed to add payment method',
        description: message,
      })
      throw err // Re-throw to show in form
    }
  }

  const handleEditSubmit = async (formData: PaymentMethodFormData) => {
    if (!dialogState.paymentMethod) return

    try {
      await updatePaymentMethod.mutateAsync({
        id: dialogState.paymentMethod.id,
        data: formData
      })
      
      toastSuccess({
        title: 'Payment method updated',
        description: `Successfully updated ${formData.name}`,
      })
      
      handleCloseDialog()
      
    } catch (err: any) {
      const { message } = parseSupabaseError(err)
      toastError({
        title: 'Failed to update payment method',
        description: message,
      })
      throw err // Re-throw to show in form
    }
  }

  const handleDeleteConfirm = async () => {
    if (!dialogState.paymentMethod) return

    try {
      await deletePaymentMethod.mutateAsync(dialogState.paymentMethod.id)
      
      toastSuccess({
        title: 'Payment method deleted',
        description: `Successfully deleted ${dialogState.paymentMethod.name}`,
      })
      
      handleCloseDialog()
      
    } catch (err: any) {
      const { message } = parseSupabaseError(err)
      toastError({
        title: 'Failed to delete payment method',
        description: message,
      })
    }
  }

  if (isLoading) {
    return (
      <div className={cn('flex items-center justify-center py-8', className)}>
        <LoadingSpinner />
      </div>
    )
  }

  if (error) {
    return (
      <div className={cn('space-y-4', className)}>
        <ErrorMessage message="Failed to load payment methods" />
        <Button onClick={() => refetch()} variant="outline">
          Try Again
        </Button>
      </div>
    )
  }

  return (
    <div className={cn('space-y-6', className)}>
      {/* Header with Add Button */}
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Payment Methods</h2>
          <p className="mt-0.5 text-[13px] text-slate-500">
            Manage your payment methods for subscriptions
          </p>
        </div>
        <Button onClick={handleOpenAddDialog} className="flex-shrink-0">
          <Plus className="w-4 h-4" />
          Add Payment Method
        </Button>
      </div>

      {/* Payment Methods Grid */}
      {paymentMethods.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {paymentMethods.map((paymentMethod) => (
            <PaymentMethodCard
              key={paymentMethod.id}
              paymentMethod={paymentMethod}
              onEdit={handleOpenEditDialog}
              onDelete={handleOpenDeleteDialog}
              onSetDefault={handleSetDefault}
              onViewSubscriptions={handleOpenViewSubscriptionsDialog}
            />
          ))}
        </div>
      ) : (
        /* Empty State */
        <Card className="text-center">
          <CardContent className="space-y-4 px-6 py-14">
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-500 shadow-xs">
              <CreditCard className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900">No payment methods</h3>
              <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">
                Add a payment method to track which subscriptions are charged to which accounts.
              </p>
            </div>
            <Button onClick={handleOpenAddDialog}>
              <Plus className="w-4 h-4" />
              Add Your First Payment Method
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Add Payment Method Dialog */}
      <Dialog 
        open={dialogState.type === 'add'} 
        onOpenChange={(open) => !open && handleCloseDialog()}
      >
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add Payment Method</DialogTitle>
            <DialogDescription>
              Add a new payment method to track your subscription payments.
            </DialogDescription>
          </DialogHeader>
          
          <PaymentMethodForm
            onSubmit={handleCreateSubmit}
            onCancel={handleCloseDialog}
            isLoading={createPaymentMethod.isPending}
            mode="create"
            className="mt-4"
          />
        </DialogContent>
      </Dialog>

      {/* Edit Payment Method Dialog */}
      <Dialog 
        open={dialogState.type === 'edit'} 
        onOpenChange={(open) => !open && handleCloseDialog()}
      >
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Payment Method</DialogTitle>
            <DialogDescription>
              Update your payment method information.
            </DialogDescription>
          </DialogHeader>
          
          {dialogState.paymentMethod && (
            <PaymentMethodForm
              initialData={dialogState.paymentMethod}
              onSubmit={handleEditSubmit}
              onCancel={handleCloseDialog}
              isLoading={updatePaymentMethod.isPending}
              mode="edit"
              className="mt-4"
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog 
        open={dialogState.type === 'delete'} 
        onOpenChange={(open) => !open && handleCloseDialog()}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Delete Payment Method</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this payment method?
            </DialogDescription>
          </DialogHeader>
          
          {dialogState.paymentMethod && (
            <div className="space-y-4 mt-4">
              <div className="rounded-lg border border-slate-200 px-4 py-3">
                <h4 className="text-sm font-medium text-slate-900">
                  {dialogState.paymentMethod.name}
                </h4>
                <p className="mt-0.5 text-[13px] text-slate-500">
                  {dialogState.paymentMethod.linked_subscriptions} active subscription(s)
                </p>
              </div>
              
              {dialogState.paymentMethod.linked_subscriptions > 0 && (
                <div className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3">
                  <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0 text-amber-600" />
                  <div className="text-sm">
                    <p className="font-medium text-amber-900">Cannot delete payment method</p>
                    <p className="mt-0.5 text-[13px] text-amber-800">
                      This payment method is currently being used by {dialogState.paymentMethod.linked_subscriptions} active subscription(s).
                      Please update those subscriptions to use a different payment method first.
                    </p>
                  </div>
                </div>
              )}
              
              <div className="flex items-center justify-end gap-2 pt-2">
                <Button variant="outline" onClick={handleCloseDialog}>
                  Cancel
                </Button>
                <Button
                  variant="destructive"
                  onClick={handleDeleteConfirm}
                  disabled={dialogState.paymentMethod.linked_subscriptions > 0 || deletePaymentMethod.isPending}
                >
                  {deletePaymentMethod.isPending ? 'Deleting...' : 'Delete Payment Method'}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Affected Subscriptions Dialog */}
      <AffectedSubscriptionsDialog
        paymentMethod={dialogState.paymentMethod}
        subscriptions={affectedSubscriptions}
        isOpen={dialogState.type === 'view-subscriptions'}
        onClose={handleCloseDialog}
        isLoading={isLoadingSubscriptions}
        onUpdatePaymentMethod={(subscriptionId) => {
          // Navigate to subscription edit with payment method focus
          console.log('Update payment method for subscription:', subscriptionId)
          handleCloseDialog()
        }}
        onEditSubscription={(subscription) => {
          // Navigate to subscription edit
          console.log('Edit subscription:', subscription.id)
          handleCloseDialog()
        }}
      />
    </div>
  )
}