import * as React from 'react'
import { cn } from '../../lib/utils'

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<'input'>>(
  ({ className, type = 'text', ...props }, ref) => {
    return (
        <input
        type={type}
        ref={ref}
        className={cn(
          'shadcn-input w-full bg-white text-sm text-slate-900 placeholder:text-slate-400',
          className,
        )}
        {...props}
      />
    )
  },
)

Input.displayName = 'Input'

export { Input }
