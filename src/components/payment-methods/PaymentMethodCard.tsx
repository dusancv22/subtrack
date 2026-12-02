import { useState } from 'react'
import { MoreVertical, CreditCard, Banknote, Building, Star, Edit3, Trash2, ExternalLink } from 'lucide-react'
import {
  Card,
  CardContent,
  CardHeader,
  Button,
  Badge,
} from '@/components/ui'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'
import type { PaymentMethodWithUsage } from '@/types/payment-method'
import {
  PaymentType,
  isCardType,
  isPayPalType,
  isBankAccountType,
  getPaymentMethodDisplayName,
  getExpirationWarningLevel,
  formatExpirationDate
} from '@/types/payment-method'

export interface PaymentMethodCardProps {
  paymentMethod: PaymentMethodWithUsage
  onEdit?: (paymentMethod: PaymentMethodWithUsage) => void
  onDelete?: (paymentMethod: PaymentMethodWithUsage) => void
  onSetDefault?: (paymentMethod: PaymentMethodWithUsage) => void
  onViewSubscriptions?: (paymentMethod: PaymentMethodWithUsage) => void
  className?: string
}

function getPaymentMethodIcon(type: PaymentType) {
  switch (type) {
    case PaymentType.CREDIT_CARD:
    case PaymentType.DEBIT_CARD:
      return CreditCard
    case PaymentType.PAYPAL:
    case PaymentType.CRYPTO:
    case PaymentType.OTHER:
      return Banknote
    case PaymentType.BANK_ACCOUNT:
      return Building
    default:
      return CreditCard
  }
}

// Card networks share one neutral treatment; colour is reserved for status.
function getCardTypeColor(_cardType?: string | null): string {
  return 'text-slate-700'
}

export function PaymentMethodCard({
  paymentMethod,
  onEdit,
  onDelete,
  onSetDefault,
  onViewSubscriptions,
  className
}: PaymentMethodCardProps) {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false)
  
  const Icon = getPaymentMethodIcon(paymentMethod.type)
  const displayName = getPaymentMethodDisplayName(paymentMethod)
  const expirationWarning = getExpirationWarningLevel(paymentMethod)
  
  const handleEdit = () => {
    setIsDropdownOpen(false)
    onEdit?.(paymentMethod)
  }

  const handleDelete = () => {
    setIsDropdownOpen(false)
    onDelete?.(paymentMethod)
  }

  const handleSetDefault = () => {
    setIsDropdownOpen(false)
    onSetDefault?.(paymentMethod)
  }

  const handleViewSubscriptions = () => {
    setIsDropdownOpen(false)
    onViewSubscriptions?.(paymentMethod)
  }

  return (
    <Card className={cn(
      'relative flex flex-col transition-colors hover:border-slate-300',
      className
    )}>
      <CardHeader className="p-4 pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className={cn(
              'flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg border',
              paymentMethod.is_default ? 'border-blue-100 bg-blue-50 text-blue-600' : 'border-slate-200 bg-slate-50 text-slate-500'
            )}>
              <Icon className="h-[18px] w-[18px]" />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <h3 className="truncate text-sm font-semibold text-slate-900">
                  {paymentMethod.name}
                </h3>
                {paymentMethod.is_default && (
                  <Badge variant="default">
                    <Star />
                    Default
                  </Badge>
                )}
              </div>

              <div className="mt-0.5 flex items-center gap-1.5">
                {isCardType(paymentMethod.type) && paymentMethod.card_type && (
                  <span className={cn(
                    'text-[13px] font-medium',
                    getCardTypeColor(paymentMethod.card_type)
                  )}>
                    {paymentMethod.card_type}
                  </span>
                )}

                <span className="truncate text-[13px] tabular-nums text-slate-500">
                  {isCardType(paymentMethod.type) && paymentMethod.last_four
                    ? `****${paymentMethod.last_four}`
                    : isPayPalType(paymentMethod.type) && paymentMethod.paypal_email
                    ? paymentMethod.paypal_email
                    : isBankAccountType(paymentMethod.type) && paymentMethod.bank_name
                    ? paymentMethod.bank_name
                    : displayName
                  }
                </span>
              </div>
            </div>
          </div>

          <DropdownMenu open={isDropdownOpen} onOpenChange={setIsDropdownOpen}>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="-mr-1.5 -mt-1 h-8 w-8 flex-shrink-0 p-0 text-slate-400 hover:text-slate-700"
              >
                <MoreVertical className="w-4 h-4" />
                <span className="sr-only">Open menu</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-[200px]">
              {onEdit && (
                <DropdownMenuItem onClick={handleEdit}>
                  <Edit3 className="w-4 h-4 mr-2" />
                  Edit
                </DropdownMenuItem>
              )}
              
              {onSetDefault && !paymentMethod.is_default && (
                <DropdownMenuItem onClick={handleSetDefault}>
                  <Star className="w-4 h-4 mr-2" />
                  Set as Default
                </DropdownMenuItem>
              )}
              
              {onViewSubscriptions && paymentMethod.linked_subscriptions > 0 && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleViewSubscriptions}>
                    <ExternalLink className="w-4 h-4 mr-2" />
                    View Subscriptions ({paymentMethod.linked_subscriptions})
                  </DropdownMenuItem>
                </>
              )}
              
              {onDelete && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={handleDelete}
                    className="text-red-600 focus:bg-red-50 focus:text-red-700 [&_svg]:text-red-500"
                    disabled={paymentMethod.linked_subscriptions > 0}
                  >
                    <Trash2 className="w-4 h-4 mr-2" />
                    Delete
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col p-4 pt-0">
        <div className="flex flex-1 flex-col gap-3">
          {/* Expiration Date for Cards */}
          {isCardType(paymentMethod.type) && paymentMethod.expiration_month && paymentMethod.expiration_year && (
            <div className="flex items-center justify-between">
              <span className="text-[13px] text-slate-500">Expires</span>
              <div className="flex items-center gap-2">
                <span className={cn(
                  'text-[13px] font-medium tabular-nums',
                  expirationWarning === 'danger' && 'text-red-700',
                  expirationWarning === 'warning' && 'text-amber-700',
                  expirationWarning === 'none' && 'text-slate-900'
                )}>
                  {formatExpirationDate(paymentMethod.expiration_month, paymentMethod.expiration_year)}
                </span>
                {expirationWarning !== 'none' && (
                  <Badge
                    variant={expirationWarning === 'danger' ? 'destructive' : 'warning'}
                  >
                    {expirationWarning === 'danger' ? 'Expires Soon' : 'Check Date'}
                  </Badge>
                )}
              </div>
            </div>
          )}

          {/* Usage Statistics */}
          <div className="mt-auto flex items-end justify-between gap-2 border-t border-slate-100 pt-3">
            <div className="flex items-center gap-5">
              <div>
                <div className="text-sm font-semibold tabular-nums text-slate-900">
                  {paymentMethod.linked_subscriptions}
                </div>
                <div className="text-xs text-slate-500">
                  {paymentMethod.linked_subscriptions === 1 ? 'Subscription' : 'Subscriptions'}
                </div>
              </div>

              {paymentMethod.total_monthly_cost > 0 && (
                <div>
                  <div className="text-sm font-semibold tabular-nums text-slate-900">
                    ${paymentMethod.total_monthly_cost.toFixed(2)}
                  </div>
                  <div className="text-xs text-slate-500">Monthly</div>
                </div>
              )}
            </div>

            {paymentMethod.linked_subscriptions > 0 && onViewSubscriptions && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleViewSubscriptions}
                className="-mr-2 h-7 gap-1 px-2 text-xs text-blue-600 hover:bg-blue-50 hover:text-blue-700 [&_svg]:size-3"
              >
                View Affected Subscriptions
                <ExternalLink className="h-3 w-3" />
              </Button>
            )}
          </div>

          {/* Deletion Warning */}
          {paymentMethod.linked_subscriptions > 0 && (
            <div className="rounded-md bg-slate-50 px-2.5 py-2 text-xs leading-5 text-slate-500">
              This payment method cannot be deleted while linked to active subscriptions.
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}