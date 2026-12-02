import { Badge, type BadgeProps } from "./Badge"
import { cn } from "@/utils"

export interface NotificationBadgeProps extends Omit<BadgeProps, 'children'> {
  count: number
  maxCount?: number
  'aria-label'?: string
}

/**
 * Notification badge component for displaying counts (e.g., expiring items, alerts)
 * Only renders when count > 0
 */
export function NotificationBadge({ 
  count, 
  maxCount = 99, 
  className,
  'aria-label': ariaLabel,
  ...props 
}: NotificationBadgeProps) {
  // Don't render if count is 0 or negative
  if (count <= 0) {
    return null
  }

  const displayCount = count > maxCount ? `${maxCount}+` : count.toString()
  
  return (
    <Badge
      variant="warning"
      className={cn(
        "ml-2 px-1.5 py-0.5 min-w-[20px] h-5 flex items-center justify-center text-xs leading-none",
        className
      )}
      aria-label={ariaLabel || `${count} notification${count !== 1 ? 's' : ''}`}
      {...props}
    >
      {displayCount}
    </Badge>
  )
}