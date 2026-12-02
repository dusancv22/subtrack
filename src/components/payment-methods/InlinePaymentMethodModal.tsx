import { useId, useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, Button, Input, Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui'
import { useToast } from '../../hooks'
import { useCreatePaymentMethod } from '../../hooks/usePaymentMethods'
import { validatePaymentMethodData } from '../../services/payment-methods'
import { PaymentType, CARD_TYPE_OPTIONS } from '../../types/payment-method'
import type { CreatePaymentMethodDto } from '../../types/payment-method'
import { CreditCard, Building2, Wallet, Loader2 } from 'lucide-react'

interface InlinePaymentMethodModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onPaymentMethodCreated?: (paymentMethodId: string) => void
}

const CARD_TYPES = [
  { value: PaymentType.CREDIT_CARD, label: 'Credit Card', icon: CreditCard },
  { value: PaymentType.DEBIT_CARD, label: 'Debit Card', icon: CreditCard },
  { value: PaymentType.BANK_ACCOUNT, label: 'Bank Account', icon: Building2 },
  { value: PaymentType.PAYPAL, label: 'PayPal', icon: Wallet },
  { value: PaymentType.OTHER, label: 'Other', icon: Wallet },
]

export function InlinePaymentMethodModal({ 
  open, 
  onOpenChange,
  onPaymentMethodCreated 
}: InlinePaymentMethodModalProps) {
  const createPaymentMethod = useCreatePaymentMethod()
  const { toast } = useToast()
  const [isSubmitting, setIsSubmitting] = useState(false)
  
  const [formData, setFormData] = useState({
    name: '',
    type: PaymentType.CREDIT_CARD,
    card_name: '',
    card_type: '',
    last_four: '',
    expiration_month: '',
    expiration_year: '',
  })

  // The modal sits inside SubscriptionForm, so its ids must not clash with the form's
  const idPrefix = useId()
  const fieldId = (field: string) => `${idPrefix}-${field}`

  const showError = (description: string) => {
    toast({
      title: 'Error',
      description,
      variant: 'destructive',
    })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.name) {
      showError('Please enter a name for this payment method')
      return
    }

    // Validate card-specific fields for credit/debit cards
    if (showCardFields) {
      if (!formData.card_name) {
        showError('Name on card is required for card payments')
        return
      }

      if (!formData.card_type) {
        showError('Card type is required for card payments')
        return
      }

      if (!formData.last_four) {
        showError('Last 4 digits are required for card payments')
        return
      }

      if (!formData.expiration_month) {
        showError('Expiry month is required for card payments')
        return
      }

      if (!formData.expiration_year) {
        showError('Expiry year is required for card payments')
        return
      }
    }

    if (!createPaymentMethod) {
      showError('Payment method service is not available')
      return
    }

    const paymentMethodData: CreatePaymentMethodDto = {
      name: formData.name,
      type: formData.type,
      card_name: showCardFields ? formData.card_name || undefined : undefined,
      card_type: showCardFields ? formData.card_type || undefined : undefined,
      last_four: formData.last_four || undefined,
      expiration_month: formData.expiration_month ? parseInt(formData.expiration_month) : undefined,
      expiration_year: formData.expiration_year ? parseInt(formData.expiration_year) : undefined,
    }

    // Saving runs the same checks (e.g. 4 digits, an expiry that has not passed).
    // Report the reason here instead of a generic failure after the request.
    if (showCardFields) {
      const [cardError] = validatePaymentMethodData(paymentMethodData)
      if (cardError) {
        showError(cardError)
        return
      }
    }

    setIsSubmitting(true)

    createPaymentMethod.mutate(paymentMethodData, {
      onSuccess: (paymentMethod) => {
        toast({
          title: 'Success',
          description: 'Payment method added successfully',
        })
        
        if (onPaymentMethodCreated && paymentMethod?.id) {
          onPaymentMethodCreated(paymentMethod.id)
        }
        
        onOpenChange(false)
        
        // Reset form
        setFormData({
          name: '',
          type: PaymentType.CREDIT_CARD,
          card_name: '',
          card_type: '',
          last_four: '',
          expiration_month: '',
          expiration_year: '',
        })
        
        setIsSubmitting(false)
      },
      onError: () => {
        showError('Failed to add payment method. Please try again.')
        setIsSubmitting(false)
      }
    })
  }

  const showCardFields = 
    formData.type === PaymentType.CREDIT_CARD || 
    formData.type === PaymentType.DEBIT_CARD

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Add Payment Method</DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor={fieldId('name')}>Name *</Label>
            <Input
              id={fieldId('name')}
              placeholder="e.g., Personal Visa, Company Card"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
              autoFocus
            />
          </div>

          <div className="space-y-2">
            <Label id={fieldId('type')}>Type</Label>
            <div role="group" aria-labelledby={fieldId('type')} className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {CARD_TYPES.map((type) => {
                const Icon = type.icon
                return (
                  <Button
                    key={type.value}
                    type="button"
                    variant="outline"
                    aria-pressed={formData.type === type.value}
                    className={formData.type === type.value
                      ? 'justify-start border-blue-600 bg-blue-50 text-blue-700 ring-1 ring-blue-600 hover:bg-blue-50 hover:text-blue-700'
                      : 'justify-start'}
                    onClick={() => {
                      const newFormData = { ...formData, type: type.value }
                      // Clear card-specific fields when switching to non-card types
                      if (type.value !== PaymentType.CREDIT_CARD && type.value !== PaymentType.DEBIT_CARD) {
                        newFormData.card_name = ''
                        newFormData.card_type = ''
                        newFormData.last_four = ''
                        newFormData.expiration_month = ''
                        newFormData.expiration_year = ''
                      }
                      setFormData(newFormData)
                    }}
                  >
                    <Icon className="w-4 h-4 mr-2" />
                    {type.label}
                  </Button>
                )
              })}
            </div>
          </div>

          {showCardFields && (
            <>
              <div className="space-y-2">
                <Label htmlFor={fieldId('card_name')}>Name on Card *</Label>
                <Input
                  id={fieldId('card_name')}
                  placeholder="John Doe"
                  value={formData.card_name}
                  onChange={(e) => setFormData({ ...formData, card_name: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor={fieldId('card_type')}>Card Type *</Label>
                <Select
                  value={formData.card_type}
                  onValueChange={(value) => setFormData({ ...formData, card_type: value })}
                >
                  <SelectTrigger id={fieldId('card_type')} aria-required>
                    <SelectValue placeholder="Select card type" />
                  </SelectTrigger>
                  <SelectContent>
                    {CARD_TYPE_OPTIONS.map((cardType) => (
                      <SelectItem key={cardType.value} value={cardType.value}>
                        {cardType.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor={fieldId('last_four')}>Last 4 Digits *</Label>
                <Input
                  id={fieldId('last_four')}
                  placeholder="1234"
                  value={formData.last_four}
                  onChange={(e) => {
                    const value = e.target.value.replace(/\D/g, '').slice(0, 4)
                    setFormData({ ...formData, last_four: value })
                  }}
                  maxLength={4}
                  aria-required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor={fieldId('expiration_month')}>Expiry Month *</Label>
                  <Input
                    id={fieldId('expiration_month')}
                    placeholder="MM"
                    value={formData.expiration_month}
                    onChange={(e) => {
                      const value = e.target.value.replace(/\D/g, '').slice(0, 2)
                      if (value === '' || (parseInt(value) >= 1 && parseInt(value) <= 12)) {
                        setFormData({ ...formData, expiration_month: value })
                      }
                    }}
                    maxLength={2}
                    aria-required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor={fieldId('expiration_year')}>Expiry Year *</Label>
                  <Input
                    id={fieldId('expiration_year')}
                    placeholder="YYYY"
                    value={formData.expiration_year}
                    onChange={(e) => {
                      const value = e.target.value.replace(/\D/g, '').slice(0, 4)
                      setFormData({ ...formData, expiration_year: value })
                    }}
                    maxLength={4}
                    aria-required
                  />
                </div>
              </div>
            </>
          )}

          <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Adding...
                </>
              ) : (
                'Add Payment Method'
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}