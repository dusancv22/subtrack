import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/utils"

const badgeVariants = cva(
  "inline-flex items-center gap-1 whitespace-nowrap rounded-md border px-1.5 py-0 text-xs font-medium leading-[18px] tabular-nums transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 [&_svg]:size-3 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "border-blue-200 bg-blue-50 text-blue-700",
        secondary:
          "border-slate-200 bg-slate-100 text-slate-700",
        destructive:
          "border-red-200 bg-red-50 text-red-700",
        outline: "border-slate-200 bg-white text-slate-700",
        // SubTrack urgency: colour only carries meaning (red = overdue, amber = due soon)
        overdue: "border-red-200 bg-red-50 text-red-700",
        urgent: "border-amber-300 bg-amber-100 text-amber-900",
        warning: "border-amber-200 bg-amber-50 text-amber-800",
        normal: "border-slate-200 bg-slate-50 text-slate-600",
        group: "border-blue-200 bg-blue-50 text-blue-700",
        personal: "border-slate-200 bg-slate-50 text-slate-600",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  )
}

// Utility function to get badge variant based on subscription due date
export function getSubscriptionUrgencyBadge(daysUntilDue: number): BadgeProps['variant'] {
  if (daysUntilDue < 0) return 'overdue'
  if (daysUntilDue <= 1) return 'urgent'
  if (daysUntilDue <= 7) return 'warning'
  return 'normal'
}

export { Badge, badgeVariants }
