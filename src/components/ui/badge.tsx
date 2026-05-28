import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '../../lib/utils'

const badgeVariants = cva(
  'inline-flex items-center rounded-full border border-transparent px-2.5 py-0.5 text-xs font-semibold transition-colors',
  {
    variants: {
      variant: {
        default: 'border-amber-300 bg-amber-100 text-amber-900',
        secondary: 'border-slate-300 bg-slate-100 text-slate-700',
        destructive: 'border-rose-300 bg-rose-100 text-rose-900',
      },
    },
    defaultVariants: {
      variant: 'secondary',
    },
  },
)

const Badge = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & VariantProps<typeof badgeVariants>
>(({ className, variant, ...props }, ref) => (
  <div
    ref={ref}
    className={cn(badgeVariants({ variant }), className)}
    {...props}
  />
))

Badge.displayName = 'Badge'

export { Badge }
