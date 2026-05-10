import * as React from "react"

type BadgeVariant = 'default' | 'outline' | 'secondary'

interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: BadgeVariant;
}

const Badge = React.forwardRef<HTMLDivElement, BadgeProps>(
  ({ className, variant = 'default', ...props }, ref) => {
    const baseClass = 'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2'

    const variantClasses: Record<BadgeVariant, string> = {
      default: 'border bg-primary text-primary-foreground',
      outline: 'border border-slate-300 bg-white text-slate-700',
      secondary: 'border border-slate-200 bg-slate-100 text-slate-700',
    }

    return (
      <div
        ref={ref}
        className={`${baseClass} ${variantClasses[variant]} ${className || ''}`}
        {...props}
      />
    )
  }
)
Badge.displayName = "Badge"
export { Badge, type BadgeVariant }
