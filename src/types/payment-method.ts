export enum PaymentType {
  CREDIT_CARD = 'credit_card',
  DEBIT_CARD = 'debit_card',
  PAYPAL = 'paypal',
  BANK_ACCOUNT = 'bank_account',
  CRYPTO = 'crypto',
  OTHER = 'other'
}

export enum CardType {
  VISA = 'Visa',
  MASTERCARD = 'Mastercard',
  AMEX = 'American Express',
  DISCOVER = 'Discover',
  OTHER = 'Other'
}

export interface PaymentMethod {
  id: string
  user_id: string
  type: PaymentType
  name: string
  card_name?: string | null
  last_four?: string | null
  card_type?: string | null
  expiration_month?: number | null
  expiration_year?: number | null
  paypal_email?: string | null
  bank_name?: string | null
  is_active: boolean
  is_default: boolean
  created_at: string
  updated_at: string
  // Computed fields from queries
  subscriptions_count?: number
  days_until_expiration?: number
}

export interface CreatePaymentMethodDto {
  type: PaymentType
  name: string
  card_name?: string
  last_four?: string
  card_type?: string
  expiration_month?: number
  expiration_year?: number
  paypal_email?: string
  bank_name?: string
  is_default?: boolean
}

export interface UpdatePaymentMethodDto {
  name?: string
  card_name?: string
  last_four?: string
  card_type?: string
  expiration_month?: number
  expiration_year?: number
  paypal_email?: string
  bank_name?: string
  is_active?: boolean
  is_default?: boolean
}

export interface PaymentMethodFormData {
  type: PaymentType
  name: string
  card_name?: string
  last_four?: string
  card_type?: string
  expiration_month?: number
  expiration_year?: number
  paypal_email?: string
  bank_name?: string
  is_default?: boolean
}

export interface ExpiringPaymentMethod extends PaymentMethod {
  days_until_expiration: number
  subscriptions_count: number
}

export interface PaymentMethodWithUsage extends PaymentMethod {
  linked_subscriptions: number
  total_monthly_cost: number
  affected_subscriptions: Array<{
    id: string
    name: string
    cost: number
    currency: string
    billing_cycle: string
    next_billing_date: string
    is_active: boolean
    group_id?: string | null
    group_name?: string | null
  }>
}

// Payment method validation helpers
export function isCardType(type: PaymentType): boolean {
  return type === PaymentType.CREDIT_CARD || type === PaymentType.DEBIT_CARD
}

export function isPayPalType(type: PaymentType): boolean {
  return type === PaymentType.PAYPAL
}

export function isBankAccountType(type: PaymentType): boolean {
  return type === PaymentType.BANK_ACCOUNT
}

export function getPaymentMethodDisplayName(paymentMethod: PaymentMethod): string {
  switch (paymentMethod.type) {
    case PaymentType.CREDIT_CARD:
    case PaymentType.DEBIT_CARD:
      return `${paymentMethod.card_type} ****${paymentMethod.last_four}`
    case PaymentType.PAYPAL:
      return paymentMethod.paypal_email || 'PayPal'
    case PaymentType.BANK_ACCOUNT:
      return paymentMethod.bank_name || 'Bank Account'
    default:
      return paymentMethod.name
  }
}

export function getExpirationWarningLevel(paymentMethod: PaymentMethod): 'none' | 'warning' | 'danger' {
  if (!isCardType(paymentMethod.type) || !paymentMethod.expiration_month || !paymentMethod.expiration_year) {
    return 'none'
  }

  const now = new Date()
  const expiration = new Date(paymentMethod.expiration_year, paymentMethod.expiration_month - 1)
  const daysUntilExpiration = Math.floor((expiration.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))

  if (daysUntilExpiration <= 30) return 'danger'
  if (daysUntilExpiration <= 60) return 'warning'
  return 'none'
}

export function formatExpirationDate(month?: number | null, year?: number | null): string {
  if (!month || !year) return 'N/A'
  return `${month.toString().padStart(2, '0')}/${year.toString().slice(-2)}`
}

export const CARD_TYPE_OPTIONS = [
  { value: CardType.VISA, label: 'Visa' },
  { value: CardType.MASTERCARD, label: 'Mastercard' },
  { value: CardType.AMEX, label: 'American Express' },
  { value: CardType.DISCOVER, label: 'Discover' },
  { value: CardType.OTHER, label: 'Other' }
]

export const PAYMENT_TYPE_OPTIONS = [
  { value: PaymentType.CREDIT_CARD, label: 'Credit Card' },
  { value: PaymentType.DEBIT_CARD, label: 'Debit Card' },
  { value: PaymentType.PAYPAL, label: 'PayPal' },
  { value: PaymentType.BANK_ACCOUNT, label: 'Bank Account' },
  { value: PaymentType.CRYPTO, label: 'Cryptocurrency' },
  { value: PaymentType.OTHER, label: 'Other' }
]

// Generate month options
export const MONTH_OPTIONS = Array.from({ length: 12 }, (_, i) => {
  const month = i + 1
  const monthName = new Date(2000, i).toLocaleDateString('en-US', { month: 'long' })
  return {
    value: month,
    label: `${month.toString().padStart(2, '0')} - ${monthName}`
  }
})

// Generate year options (current year + 20 years)
export const YEAR_OPTIONS = Array.from({ length: 21 }, (_, i) => {
  const year = new Date().getFullYear() + i
  return {
    value: year,
    label: year.toString()
  }
})