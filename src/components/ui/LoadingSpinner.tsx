import { cn } from '@/lib/utils'
import { Card, CardContent } from './card'

interface LoadingSpinnerProps {
  size?: 'small' | 'medium' | 'large'
  className?: string
}

const sizeClasses = {
  small: 'h-4 w-4',
  medium: 'h-8 w-8',
  large: 'h-12 w-12'
}

export default function LoadingSpinner({ size = 'medium', className }: LoadingSpinnerProps) {
  return (
    <div
      className={cn(
        'animate-spin rounded-full border-2 border-slate-200 border-t-blue-600',
        sizeClasses[size],
        className
      )}
    />
  )
}

// Convenience component for full-screen loading
export function LoadingScreen({ message = 'Loading...' }: { message?: string }) {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <Card className="max-w-md">
        <CardContent className="flex flex-col items-center justify-center py-8">
          <LoadingSpinner size="large" className="mb-4" />
          <p className="text-sm text-slate-500">{message}</p>
        </CardContent>
      </Card>
    </div>
  )
}