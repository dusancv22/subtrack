import { CreditCard, AlertTriangle } from 'lucide-react'
import { PaymentMethodsList } from '@/components/payment-methods/PaymentMethodsList'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Badge,
  LoadingSpinner,
} from '@/components/ui'
import {
  usePaymentMethods,
  useExpiringPaymentMethods,
  useHasPaymentMethods
} from '@/hooks/usePaymentMethods'
import { cn } from '@/lib/utils'
import { formatExpirationDate, getExpirationWarningLevel } from '@/types/payment-method'

export function PaymentMethods() {
  // Queries
  const { data: hasPaymentMethods, isLoading: isLoadingHasPaymentMethods } = useHasPaymentMethods()
  const { data: expiringPaymentMethods = [], isLoading: isLoadingExpiring } = useExpiringPaymentMethods(60) // 60 days
  const { refetch: refetchPaymentMethods } = usePaymentMethods()

  const handlePaymentMethodAdded = () => {
    // Refetch queries to update stats
    refetchPaymentMethods()
  }

  if (isLoadingHasPaymentMethods) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <LoadingSpinner />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="page-title">Payment Methods</h1>
        <p className="page-description">
          Manage your payment methods and track subscription payments
        </p>
      </div>

      {/* Expiring Cards Alert */}
      {expiringPaymentMethods.length > 0 && (
        <Card className="overflow-hidden border-amber-200">
          <CardHeader className="flex-row items-start justify-between gap-4 space-y-0 border-b border-amber-100 bg-amber-50 px-5 py-3.5">
            <div className="flex items-start gap-3">
              <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-white text-amber-600 ring-1 ring-amber-200">
                <AlertTriangle className="h-4 w-4" />
              </div>
              <div>
                <CardTitle className="text-sm text-amber-900">
                  Cards Expiring Soon
                </CardTitle>
                <p className="mt-0.5 text-[13px] text-amber-800">
                  The following payment methods will expire soon. Update them to avoid disruption to your subscriptions.
                </p>
              </div>
            </div>
            <Badge variant="warning" className="flex-shrink-0">
              {expiringPaymentMethods.length} card(s)
            </Badge>
          </CardHeader>
          <CardContent className="p-0">
            <div>
              <div className="divide-y divide-slate-100">
                {expiringPaymentMethods.slice(0, 3).map((paymentMethod) => {
                  const warningLevel = getExpirationWarningLevel(paymentMethod)
                  return (
                    <div
                      key={paymentMethod.id}
                      className="flex items-center justify-between gap-4 px-5 py-3"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
                          <CreditCard className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-slate-900">
                            {paymentMethod.name}
                          </p>
                          <p className="text-[13px] tabular-nums text-slate-500">
                            {paymentMethod.card_type} ****{paymentMethod.last_four}
                            {paymentMethod.subscriptions_count > 0 && (
                              <span className="ml-2">
                                • {paymentMethod.subscriptions_count} subscription(s)
                              </span>
                            )}
                          </p>
                        </div>
                      </div>
                      
                      <div className="flex-shrink-0 text-right">
                        <div className="flex items-center gap-2">
                          <span className={cn(
                            'text-sm font-medium tabular-nums',
                            warningLevel === 'danger' && 'text-red-700',
                            warningLevel === 'warning' && 'text-amber-700'
                          )}>
                            {formatExpirationDate(paymentMethod.expiration_month, paymentMethod.expiration_year)}
                          </span>
                          <Badge
                            variant={warningLevel === 'danger' ? 'destructive' : warningLevel === 'warning' ? 'warning' : 'outline'}
                          >
                            {paymentMethod.days_until_expiration > 0 
                              ? `${paymentMethod.days_until_expiration} days`
                              : 'Expired'
                            }
                          </Badge>
                        </div>
                      </div>
                    </div>
                  )
                })}
                
                {expiringPaymentMethods.length > 3 && (
                  <p className="px-5 py-2.5 text-[13px] text-slate-500">
                    And {expiringPaymentMethods.length - 3} more card(s)...
                  </p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Quick Stats - only show if user has payment methods */}
      {hasPaymentMethods && (
        <section
          aria-label="Payment method summary"
          className="grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200 shadow-xs sm:grid-cols-3"
        >
          <div className="bg-white px-5 py-4">
            <p className="text-[13px] font-medium text-slate-500">Total Payment Methods</p>
            <p className="mt-1 text-2xl font-semibold tracking-tight tabular-nums text-slate-900">
              {isLoadingExpiring ? '-' : expiringPaymentMethods.length}
            </p>
          </div>

          <div className="bg-white px-5 py-4">
            <p className="text-[13px] font-medium text-slate-500">Expiring Soon</p>
            <p className="mt-1 text-2xl font-semibold tracking-tight tabular-nums text-slate-900">
              {isLoadingExpiring ? '-' : expiringPaymentMethods.filter(pm => pm.days_until_expiration <= 30).length}
            </p>
          </div>

          <div className="bg-white px-5 py-4">
            <p className="text-[13px] font-medium text-slate-500">With Active Subscriptions</p>
            <p className="mt-1 text-2xl font-semibold tracking-tight tabular-nums text-slate-900">
              {isLoadingExpiring ? '-' : expiringPaymentMethods.filter(pm => pm.subscriptions_count > 0).length}
            </p>
          </div>
        </section>
      )}

      {/* Payment Methods List */}
      <PaymentMethodsList onPaymentMethodAdded={handlePaymentMethodAdded} />

      {/* Tips for New Users */}
      {!hasPaymentMethods && (
        <Card>
          <CardHeader>
            <CardTitle>Why add payment methods?</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid gap-x-6 gap-y-4 md:grid-cols-2">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-50">
                  <span className="text-xs font-semibold tabular-nums text-slate-600">1</span>
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-900">Track subscription payments</p>
                  <p className="text-[13px] text-slate-500">
                    See which card or account each subscription is charged to
                  </p>
                </div>
              </div>
              
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-50">
                  <span className="text-xs font-semibold tabular-nums text-slate-600">2</span>
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-900">Get expiration alerts</p>
                  <p className="text-[13px] text-slate-500">
                    Receive warnings when cards are about to expire
                  </p>
                </div>
              </div>
              
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-50">
                  <span className="text-xs font-semibold tabular-nums text-slate-600">3</span>
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-900">Organize spending</p>
                  <p className="text-[13px] text-slate-500">
                    Group subscriptions by payment method for better budgeting
                  </p>
                </div>
              </div>
              
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-50">
                  <span className="text-xs font-semibold tabular-nums text-slate-600">4</span>
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-900">Prevent failed payments</p>
                  <p className="text-[13px] text-slate-500">
                    Update payment info before subscriptions are affected
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
export default PaymentMethods
