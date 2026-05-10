import * as React from "react"
const Separator = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={`bg-border ${className || 'h-[1px] w-full'}`} {...props} />
  )
)
Separator.displayName = "Separator"
export { Separator }
