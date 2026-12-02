import { PaymentMethod } from '@/types/payment-method'
import { getLocalStorageItem, setLocalStorageItem } from './localStorage'

export type ExpirationSeverity = 'critical' | 'warning' | 'info' | 'ok'

/**
 * Calculate days until expiration for a payment method
 */
export function calculateDaysUntilExpiration(paymentMethod: PaymentMethod): number | null {
  if (!paymentMethod.expiration_month || !paymentMethod.expiration_year) {
    return null
  }

  const now = new Date()
  const expiration = new Date(paymentMethod.expiration_year, paymentMethod.expiration_month - 1, 1)
  
  // Get the last day of the expiration month
  const lastDay = new Date(paymentMethod.expiration_year, paymentMethod.expiration_month, 0)
  expiration.setDate(lastDay.getDate())
  
  const diffTime = expiration.getTime() - now.getTime()
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24))
}

/**
 * Get expiration severity based on days until expiration
 */
export function getExpirationSeverity(daysUntilExpiration: number | null): ExpirationSeverity {
  if (daysUntilExpiration === null || daysUntilExpiration > 60) {
    return 'ok'
  }
  
  if (daysUntilExpiration < 7) {
    return 'critical'
  }
  
  if (daysUntilExpiration < 30) {
    return 'warning'
  }
  
  return 'info'
}

/**
 * Format expiration message based on days until expiration
 */
export function formatExpirationMessage(daysUntilExpiration: number): string {
  if (daysUntilExpiration < 0) {
    const daysOverdue = Math.abs(daysUntilExpiration)
    return `Expired ${daysOverdue} day${daysOverdue === 1 ? '' : 's'} ago`
  }
  
  if (daysUntilExpiration === 0) {
    return 'Expires today'
  }
  
  if (daysUntilExpiration === 1) {
    return 'Expires tomorrow'
  }
  
  if (daysUntilExpiration <= 7) {
    return `Expires in ${daysUntilExpiration} days`
  }
  
  if (daysUntilExpiration <= 30) {
    return `Expires in ${daysUntilExpiration} days`
  }
  
  return `Expires in ${daysUntilExpiration} days`
}

/**
 * Get severity-based styling classes
 */
export function getSeverityStyles(severity: ExpirationSeverity) {
  switch (severity) {
    case 'critical':
      return {
        container: 'bg-red-50 border-red-200',
        text: 'text-red-800',
        accent: 'text-red-600',
        button: 'bg-red-600 hover:bg-red-700',
        icon: 'text-red-500'
      }
    case 'warning':
      return {
        container: 'bg-yellow-50 border-yellow-200',
        text: 'text-yellow-800',
        accent: 'text-yellow-600',
        button: 'bg-yellow-600 hover:bg-yellow-700',
        icon: 'text-yellow-500'
      }
    case 'info':
      return {
        container: 'bg-blue-50 border-blue-200',
        text: 'text-blue-800',
        accent: 'text-blue-600',
        button: 'bg-blue-600 hover:bg-blue-700',
        icon: 'text-blue-500'
      }
    default:
      return {
        container: 'bg-gray-50 border-gray-200',
        text: 'text-gray-800',
        accent: 'text-gray-600',
        button: 'bg-gray-600 hover:bg-gray-700',
        icon: 'text-gray-500'
      }
  }
}

/**
 * Check if expiration alert should be shown (not dismissed within 24 hours)
 */
export function shouldShowExpirationAlert(): boolean {
  const dismissedAt = getLocalStorageItem<string>('expiringCardsAlertDismissed')
  
  if (!dismissedAt) {
    return true
  }
  
  const dismissedTime = new Date(dismissedAt).getTime()
  const now = new Date().getTime()
  const twentyFourHours = 24 * 60 * 60 * 1000
  
  return (now - dismissedTime) > twentyFourHours
}

/**
 * Mark expiration alert as dismissed
 */
export function dismissExpirationAlert(): void {
  setLocalStorageItem('expiringCardsAlertDismissed', new Date().toISOString())
}

/**
 * Get alert title based on severity and count
 */
export function getAlertTitle(severity: ExpirationSeverity, count: number): string {
  const cardText = count === 1 ? 'Payment Method' : 'Payment Methods'
  
  switch (severity) {
    case 'critical':
      return `${count} ${cardText} Expiring Soon`
    case 'warning':
      return `${count} ${cardText} Expiring This Month`
    case 'info':
      return `${count} ${cardText} Expiring Within 60 Days`
    default:
      return `${count} ${cardText} Need Attention`
  }
}

/**
 * Get alert description based on severity
 */
export function getAlertDescription(severity: ExpirationSeverity): string {
  switch (severity) {
    case 'critical':
      return 'These payment methods expire within 7 days. Update them now to avoid service disruptions.'
    case 'warning':
      return 'These payment methods expire within 30 days. Consider updating them soon.'
    case 'info':
      return 'These payment methods expire within 60 days. Plan to update them.'
    default:
      return 'These payment methods need your attention.'
  }
}

/**
 * Group expiring payment methods by severity
 */
export function groupBySeverity(expiringMethods: Array<PaymentMethod & { days_until_expiration: number }>) {
  const groups: Record<ExpirationSeverity, Array<PaymentMethod & { days_until_expiration: number }>> = {
    critical: [],
    warning: [],
    info: [],
    ok: []
  }
  
  expiringMethods.forEach(method => {
    const severity = getExpirationSeverity(method.days_until_expiration)
    groups[severity].push(method)
  })
  
  return groups
}

/**
 * Get the highest priority severity from a list
 */
export function getHighestSeverity(severities: ExpirationSeverity[]): ExpirationSeverity {
  if (severities.includes('critical')) return 'critical'
  if (severities.includes('warning')) return 'warning'
  if (severities.includes('info')) return 'info'
  return 'ok'
}