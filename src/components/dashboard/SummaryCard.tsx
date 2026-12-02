import { cn } from '@/lib/utils'
import { TrendingUp, TrendingDown } from 'lucide-react'
import { LoadingSpinner, Card, CardContent, Skeleton } from '@/components/ui'

export interface SummaryCardProps {
  title: string
  value: string | number
  subtitle?: string
  icon?: React.ReactNode
  variant?: 'default' | 'currency' | 'count' | 'percentage' | 'trend'
  trend?: {
    value: number
    isPositive: boolean
    label: string
  }
  isLoading?: boolean
  error?: string
  className?: string
  onClick?: () => void
}

/**
 * A single metric: quiet label, large tabular value, one line of context.
 * Every variant shares one neutral surface; colour is reserved for meaning
 * (trend direction), so `variant` no longer tints the card.
 */
export function SummaryCard({
  title,
  value,
  subtitle,
  icon,
  trend,
  isLoading = false,
  error,
  className,
  onClick,
}: SummaryCardProps) {
  if (isLoading) {
    return (
      <Card className={className}>
        <CardContent className="flex h-24 items-center justify-center p-5">
          <LoadingSpinner size="small" />
        </CardContent>
      </Card>
    )
  }

  if (error) {
    return (
      <Card className={cn('border-red-200 bg-red-50', className)}>
        <CardContent className="flex h-24 flex-col items-center justify-center p-5">
          <div className="text-sm font-medium text-red-700">Error</div>
          <div className="mt-1 text-xs text-red-600">{error}</div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card
      className={cn(
        'transition-colors',
        onClick && 'cursor-pointer hover:bg-slate-50/80',
        className
      )}
      onClick={onClick}
    >
      <CardContent className="p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <p className="truncate text-[13px] font-medium text-slate-500">{title}</p>
          {icon && (
            <span className="flex-shrink-0 text-slate-400 [&_svg]:h-4 [&_svg]:w-4">
              {icon}
            </span>
          )}
        </div>
        <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <p className="text-xl font-semibold tracking-tight tabular-nums text-slate-900 sm:text-2xl">
            {typeof value === 'number' ? value.toLocaleString() : value}
          </p>
          {trend && (
            <span className={cn(
              'inline-flex items-center gap-1 text-xs font-medium',
              trend.isPositive ? 'text-emerald-700' : 'text-red-700'
            )}>
              {trend.isPositive ? (
                <TrendingUp className="h-3 w-3" />
              ) : (
                <TrendingDown className="h-3 w-3" />
              )}
              {Math.abs(trend.value)}% {trend.label}
            </span>
          )}
        </div>
        {subtitle && (
          <p className="mt-1 whitespace-pre-line text-xs leading-5 tabular-nums text-slate-500">{subtitle}</p>
        )}
      </CardContent>
    </Card>
  )
}

export function SummaryCardSkeleton({ className }: { className?: string }) {
  return (
    <Card className={className}>
      <CardContent className="p-5">
        <Skeleton className="mb-3 h-3.5 w-24" />
        <Skeleton className="mb-2 h-7 w-28" />
        <Skeleton className="h-3 w-32" />
      </CardContent>
    </Card>
  )
}
