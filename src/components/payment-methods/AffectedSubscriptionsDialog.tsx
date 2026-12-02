import { useState } from 'react'
import { ExternalLink, Calendar, DollarSign, Users, Edit, AlertTriangle } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/Badge'
import { LoadingSpinner } from '@/components/ui'
import { formatCurrency, formatDate, formatBillingCycle } from '@/utils'
import { cn } from '@/lib/utils'
import type { PaymentMethod, PaymentMethodWithUsage } from '@/types/payment-method'
import type { Subscription } from '@/types'

export interface AffectedSubscriptionsDialogProps {
  // undefined is accepted because PaymentMethodsList passes it before a method is selected; the component returns null for it
  paymentMethod: PaymentMethod | PaymentMethodWithUsage | null | undefined
  subscriptions: Subscription[]
  isOpen: boolean
  onClose: () => void
  isLoading?: boolean
  onUpdatePaymentMethod?: (subscriptionId: string) => void
  onEditSubscription?: (subscription: Subscription) => void
  className?: string
}

interface SubscriptionItemProps {
  subscription: Subscription & { 
    group_name?: string | null
    next_payment_date?: string
  }
  onUpdatePaymentMethod?: (subscriptionId: string) => void
  onEditSubscription?: (subscription: Subscription) => void
  onVisitWebsite?: (url: string) => void
}

function SubscriptionItem({ 
  subscription, 
  onUpdatePaymentMethod,
  onEditSubscription,
  onVisitWebsite 
}: SubscriptionItemProps) {
  const nextPaymentDate = subscription.next_payment_date || subscription.next_billing_date
  const isOverdue = nextPaymentDate && new Date(nextPaymentDate) < new Date()
  const isDueSoon = nextPaymentDate && 
    new Date(nextPaymentDate).getTime() - new Date().getTime() < 7 * 24 * 60 * 60 * 1000
  
  return (
    <div className="space-y-3 rounded-lg border border-slate-200 p-4">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h4 className="truncate text-sm font-medium text-slate-900">
              {subscription.name}
            </h4>
            
            {subscription.group_id && (
              <Badge variant="group">
                <Users />
                {subscription.group_name || 'Group'}
              </Badge>
            )}
            
            {!subscription.is_active && (
              <Badge variant="outline">
                Inactive
              </Badge>
            )}
          </div>
          
          {subscription.description && (
            <p className="mb-2 text-[13px] text-slate-500">
              {subscription.description}
            </p>
          )}
          
          {/* Cost and billing info */}
          <div className="flex flex-wrap items-center gap-4 text-[13px] text-slate-600">
            <div className="flex items-center gap-1">
              <DollarSign className="h-3.5 w-3.5 text-slate-400" />
              <span className="font-medium tabular-nums text-slate-900">
                {formatCurrency(subscription.cost, subscription.currency)}
              </span>
              <span>/ {formatBillingCycle(subscription.billing_cycle).toLowerCase()}</span>
            </div>
            
            {nextPaymentDate && (
              <div className="flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                <span>Next: {formatDate(nextPaymentDate)}</span>
                {(isOverdue || isDueSoon) && (
                  <AlertTriangle className={cn(
                    'w-4 h-4 ml-1',
                    isOverdue ? 'text-red-600' : 'text-amber-600'
                  )} />
                )}
              </div>
            )}
          </div>
          
          {/* Status indicators */}
          {(isOverdue || isDueSoon) && (
            <div className="mt-2">
              {isOverdue && (
                <Badge variant="destructive">
                  Overdue
                </Badge>
              )}
              {isDueSoon && !isOverdue && (
                <Badge variant="warning">
                  Due Soon
                </Badge>
              )}
            </div>
          )}
        </div>
      </div>
      
      {/* Action buttons */}
      <div className="flex flex-wrap gap-1.5 border-t border-slate-100 pt-3">
        <Button
          variant="outline"
          size="sm"
          onClick={() => onUpdatePaymentMethod?.(subscription.id)}
          className="text-xs"
        >
          <Edit className="w-3 h-3 mr-1" />
          Update Payment
        </Button>
        
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onEditSubscription?.(subscription)}
          className="text-xs"
        >
          Edit Subscription
        </Button>
        
        {subscription.url && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onVisitWebsite?.(subscription.url!)}
            className="text-xs"
          >
            <ExternalLink className="w-3 h-3 mr-1" />
            Visit Website
          </Button>
        )}
      </div>
    </div>
  )
}

export function AffectedSubscriptionsDialog({
  paymentMethod,
  subscriptions,
  isOpen,
  onClose,
  isLoading = false,
  onUpdatePaymentMethod,
  onEditSubscription,
  className
}: AffectedSubscriptionsDialogProps) {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  
  if (!paymentMethod) return null
  
  // Calculate totals
  const activeSubscriptions = subscriptions.filter(sub => sub.is_active)
  const monthlyTotal = activeSubscriptions.reduce((total, sub) => {
    const monthlyEquivalent = sub.billing_cycle === 'yearly' ? sub.cost / 12 :
                             sub.billing_cycle === 'weekly' ? sub.cost * 4.33 :
                             sub.billing_cycle === 'daily' ? sub.cost * 30.44 :
                             sub.cost
    return total + monthlyEquivalent
  }, 0)
  
  const yearlyTotal = activeSubscriptions.reduce((total, sub) => {
    const yearlyEquivalent = sub.billing_cycle === 'monthly' ? sub.cost * 12 :
                            sub.billing_cycle === 'weekly' ? sub.cost * 52 :
                            sub.billing_cycle === 'daily' ? sub.cost * 365 :
                            sub.cost
    return total + yearlyEquivalent
  }, 0)
  
  // Group by category
  const categories = subscriptions.reduce((acc, sub) => {
    const category = sub.category || 'Other'
    if (!acc[category]) acc[category] = []
    acc[category].push(sub)
    return acc
  }, {} as Record<string, Subscription[]>)
  
  const filteredSubscriptions = selectedCategory 
    ? categories[selectedCategory] || []
    : subscriptions
  
  const handleVisitWebsite = (url: string) => {
    window.open(url, '_blank', 'noopener,noreferrer')
  }
  
  const displayName = paymentMethod.name || 
    (paymentMethod.card_type && paymentMethod.last_four 
      ? `${paymentMethod.card_type} ••••${paymentMethod.last_four}`
      : 'Payment Method')
  
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className={cn('max-w-2xl max-h-[80vh] overflow-hidden flex flex-col', className)}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            Subscriptions Using {displayName}
          </DialogTitle>
          <DialogDescription>
            {subscriptions.length} subscription{subscriptions.length !== 1 ? 's are' : ' is'} linked to this payment method.
            Update them before the payment method expires to avoid service disruptions.
          </DialogDescription>
        </DialogHeader>
        
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <LoadingSpinner size="large" />
          </div>
        ) : (
          <div className="flex-1 overflow-hidden flex flex-col">
            {/* Summary stats */}
            <div className="mb-5 grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-slate-200 bg-slate-200 sm:grid-cols-3">
              <div className="bg-white px-4 py-3">
                <div className="text-xs font-medium text-slate-500">
                  Total Subscriptions
                </div>
                <div className="mt-0.5 text-xl font-semibold tabular-nums text-slate-900">
                  {subscriptions.length}
                </div>
              </div>

              <div className="bg-white px-4 py-3">
                <div className="text-xs font-medium text-slate-500">
                  Monthly Total
                </div>
                <div className="mt-0.5 text-xl font-semibold tabular-nums text-slate-900">
                  {formatCurrency(monthlyTotal)}
                </div>
              </div>

              <div className="bg-white px-4 py-3">
                <div className="text-xs font-medium text-slate-500">
                  Yearly Total
                </div>
                <div className="mt-0.5 text-xl font-semibold tabular-nums text-slate-900">
                  {formatCurrency(yearlyTotal)}
                </div>
              </div>
            </div>
            
            {/* Category filter */}
            {Object.keys(categories).length > 1 && (
              <div className="mb-4 flex flex-wrap gap-1.5">
                <Button
                  variant={selectedCategory === null ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedCategory(null)}
                >
                  All ({subscriptions.length})
                </Button>
                {Object.entries(categories).map(([category, subs]) => (
                  <Button
                    key={category}
                    variant={selectedCategory === category ? "default" : "outline"}
                    size="sm"
                    onClick={() => setSelectedCategory(category)}
                  >
                    {category} ({subs.length})
                  </Button>
                ))}
              </div>
            )}
            
            {/* Subscriptions list */}
            <div className="flex-1 overflow-y-auto space-y-3">
              {filteredSubscriptions.length === 0 ? (
                <div className="py-8 text-center text-sm text-slate-500">
                  No subscriptions found.
                </div>
              ) : (
                filteredSubscriptions.map((subscription) => (
                  <SubscriptionItem
                    key={subscription.id}
                    subscription={subscription}
                    onUpdatePaymentMethod={onUpdatePaymentMethod}
                    onEditSubscription={onEditSubscription}
                    onVisitWebsite={handleVisitWebsite}
                  />
                ))
              )}
            </div>
            
            {/* Action buttons */}
            <div className="mt-4 flex flex-col gap-3 border-t border-slate-200 pt-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-[13px] text-slate-500">
                Updating this payment method will affect all linked subscriptions
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={onClose}
                >
                  Close
                </Button>
                <Button
                  onClick={() => {
                    // Navigate to payment methods page or trigger bulk update
                    onClose()
                    // Could add onBulkUpdate callback here
                  }}
                >
                  Update Payment Method
                </Button>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}