import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertTriangle, CreditCard, X, Clock, ExternalLink } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/Badge'
import { cn } from '@/lib/utils'
import type { PaymentMethod } from '@/types/payment-method'
import {
  formatExpirationMessage,
  dismissExpirationAlert,
  getAlertTitle,
  getAlertDescription,
  groupBySeverity,
  getHighestSeverity,
  type ExpirationSeverity
} from '@/utils/payment-notifications'

export interface ExpiringCardsAlertProps {
  expiringCards: Array<PaymentMethod & { days_until_expiration: number }>
  onDismiss?: () => void
  className?: string
}

interface CardItemProps {
  card: PaymentMethod & { days_until_expiration: number }
  severity: ExpirationSeverity
}

// Visual treatment per severity. Only urgent states get colour; the 60-day
// heads-up stays on a neutral surface with the accent on the icon.
const severityStyles: Record<ExpirationSeverity, {
  container: string
  iconTile: string
  title: string
  body: string
  accent: string
}> = {
  critical: {
    container: 'border-red-200 bg-red-50',
    iconTile: 'bg-white text-red-600 ring-1 ring-red-200',
    title: 'text-red-900',
    body: 'text-red-800',
    accent: 'text-red-700',
  },
  warning: {
    container: 'border-amber-200 bg-amber-50',
    iconTile: 'bg-white text-amber-600 ring-1 ring-amber-200',
    title: 'text-amber-900',
    body: 'text-amber-800',
    accent: 'text-amber-700',
  },
  info: {
    container: 'border-slate-200 bg-white shadow-xs',
    iconTile: 'bg-blue-50 text-blue-600 ring-1 ring-blue-100',
    title: 'text-slate-900',
    body: 'text-slate-600',
    accent: 'text-slate-700',
  },
  ok: {
    container: 'border-slate-200 bg-white shadow-xs',
    iconTile: 'bg-slate-100 text-slate-500',
    title: 'text-slate-900',
    body: 'text-slate-600',
    accent: 'text-slate-700',
  },
}

function CardItem({ card, severity }: CardItemProps) {
  const styles = severityStyles[severity]
  const message = formatExpirationMessage(card.days_until_expiration)

  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2.5">
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
          <CreditCard className="h-4 w-4" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="truncate text-sm font-medium text-slate-900">
              {card.name}
            </p>
            {card.is_default && (
              <Badge variant="secondary">
                Default
              </Badge>
            )}
          </div>

          <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
            {card.card_type && <span>{card.card_type}</span>}
            {card.last_four && <span className="tabular-nums">••••{card.last_four}</span>}
          </div>
        </div>
      </div>

      <div className="flex-shrink-0 text-right">
        <p className={cn('text-[13px] font-medium', styles.accent)}>
          {message}
        </p>
        {card.subscriptions_count && card.subscriptions_count > 0 && (
          <p className="mt-0.5 text-xs text-slate-500">
            {card.subscriptions_count} subscription{card.subscriptions_count !== 1 ? 's' : ''}
          </p>
        )}
      </div>
    </div>
  )
}

export function ExpiringCardsAlert({
  expiringCards,
  onDismiss,
  className
}: ExpiringCardsAlertProps) {
  const navigate = useNavigate()
  const [isExpanded, setIsExpanded] = useState(false)

  if (expiringCards.length === 0) {
    return null
  }

  // Group cards by severity
  const groupedCards = groupBySeverity(expiringCards)
  const severities = Object.keys(groupedCards).filter(
    severity => groupedCards[severity as ExpirationSeverity].length > 0
  ) as ExpirationSeverity[]

  const highestSeverity = getHighestSeverity(severities)
  const styles = severityStyles[highestSeverity] ?? severityStyles.info

  const totalCount = expiringCards.length
  const criticalCount = groupedCards.critical.length
  const warningCount = groupedCards.warning.length
  const infoCount = groupedCards.info.length

  const handleDismiss = () => {
    dismissExpirationAlert()
    onDismiss?.()
  }

  const handleViewPaymentMethods = () => {
    navigate('/payment-methods')
  }

  const getSummaryText = () => {
    const parts = []
    if (criticalCount > 0) parts.push(`${criticalCount} expiring within 7 days`)
    if (warningCount > 0) parts.push(`${warningCount} expiring within 30 days`)
    if (infoCount > 0) parts.push(`${infoCount} expiring within 60 days`)

    return parts.join(', ')
  }

  return (
    <Alert className={cn('relative rounded-xl px-4 py-3.5', styles.container, className)}>
      <div className="flex items-start gap-3">
        <div className={cn(
          'flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg',
          styles.iconTile
        )}>
          {highestSeverity === 'critical' ? (
            <AlertTriangle className="h-4 w-4" />
          ) : (
            <Clock className="h-4 w-4" />
          )}
        </div>

        <div className="min-w-0 flex-1 lg:flex lg:items-center lg:justify-between lg:gap-6">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 pr-8 lg:pr-0">
              <h3 className={cn('text-sm font-semibold', styles.title)}>
                {getAlertTitle(highestSeverity, totalCount)}
              </h3>
              <Badge
                variant={highestSeverity === 'critical' ? 'destructive' : highestSeverity === 'warning' ? 'warning' : 'secondary'}
              >
                {totalCount}
              </Badge>
            </div>

            <AlertDescription className={cn('mt-0.5 text-[13px]', styles.body)}>
              {getAlertDescription(highestSeverity)} {getSummaryText()}.
            </AlertDescription>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2 lg:mt-0 lg:flex-shrink-0 lg:pr-9">
            <Button
              onClick={handleViewPaymentMethods}
              variant="outline"
              size="sm"
            >
              <ExternalLink />
              View Payment Methods
            </Button>

            {totalCount > 1 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsExpanded(!isExpanded)}
              >
                {isExpanded ? 'Show Less' : `Show All ${totalCount} Cards`}
              </Button>
            )}

            <Button
              variant="ghost"
              size="sm"
              onClick={handleDismiss}
            >
              Don't show for 24h
            </Button>
          </div>
        </div>
      </div>

      {/* Expandable card list */}
      {isExpanded && (
        <div className="mt-3 space-y-2 pl-11">
          {/* Critical cards first */}
          {groupedCards.critical.map((card) => (
            <CardItem
              key={card.id}
              card={card}
              severity="critical"
            />
          ))}

          {/* Warning cards */}
          {groupedCards.warning.map((card) => (
            <CardItem
              key={card.id}
              card={card}
              severity="warning"
            />
          ))}

          {/* Info cards */}
          {groupedCards.info.map((card) => (
            <CardItem
              key={card.id}
              card={card}
              severity="info"
            />
          ))}
        </div>
      )}

      {/* Close button */}
      <Button
        variant="ghost"
        size="icon"
        onClick={handleDismiss}
        className="absolute right-2.5 top-2.5 h-8 w-8 text-slate-400 hover:text-slate-700"
      >
        <X />
        <span className="sr-only">Dismiss alert</span>
      </Button>
    </Alert>
  )
}
