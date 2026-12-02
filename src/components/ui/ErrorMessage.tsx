import { AlertTriangle, RefreshCw } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Card, CardContent } from './card'
import { Button } from './button'

interface ErrorMessageProps {
  title?: string
  message: string
  onRetry?: () => void
  className?: string
  variant?: 'default' | 'compact'
}

export default function ErrorMessage({
  title = 'Something went wrong',
  message,
  onRetry,
  className,
  variant = 'default'
}: ErrorMessageProps) {
  if (variant === 'compact') {
    return (
      <div className={cn('flex items-center space-x-2 text-destructive', className)}>
        <AlertTriangle className="h-4 w-4 flex-shrink-0" />
        <span className="text-sm">{message}</span>
        {onRetry && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onRetry}
            className="text-xs h-auto p-0 text-destructive hover:text-destructive underline"
          >
            Retry
          </Button>
        )}
      </div>
    )
  }

  return (
    <div className={cn('text-center', className)}>
      <div className="mx-auto mb-4 flex h-10 w-10 items-center justify-center rounded-full bg-red-50 text-red-600">
        <AlertTriangle className="h-5 w-5" />
      </div>
      <h2 className="mb-1 text-base font-semibold text-slate-900">{title}</h2>
      <p className="mx-auto mb-4 max-w-md text-sm text-slate-500">{message}</p>
      {onRetry && (
        <Button onClick={onRetry} variant="outline">
          <RefreshCw className="w-4 h-4 mr-2" />
          Try Again
        </Button>
      )}
    </div>
  )
}

// Convenience component for full-screen errors
export function ErrorScreen({ error, onRetry }: { error: Error; onRetry?: () => void }) {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="max-w-md">
        <CardContent className="p-6">
          <ErrorMessage
            message={error.message}
            onRetry={onRetry}
          />
        </CardContent>
      </Card>
    </div>
  )
}