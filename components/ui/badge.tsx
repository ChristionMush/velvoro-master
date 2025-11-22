import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const badgeVariants = cva(
  "inline-flex items-center rounded-lg border px-3 py-1 text-xs font-medium transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
  {
    variants: {
      variant: {
        default:
          "border-primary/30 bg-primary/20 text-primary shadow-sm hover:bg-primary/30",
        secondary:
          "border-secondary/30 bg-secondary/20 text-secondary-foreground hover:bg-secondary/30",
        destructive:
          "border-red-500/30 bg-red-500/20 text-red-400 shadow-sm hover:bg-red-500/30",
        outline: "border-border bg-card/50 text-foreground hover:bg-accent",
        success: "border-green-500/30 bg-green-500/20 text-green-400 shadow-sm hover:bg-green-500/30",
        warning: "border-yellow-500/30 bg-yellow-500/20 text-yellow-400 shadow-sm hover:bg-yellow-500/30",
        info: "border-blue-500/30 bg-blue-500/20 text-blue-400 shadow-sm hover:bg-blue-500/30",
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

export { Badge, badgeVariants }
