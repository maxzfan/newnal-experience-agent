import * as React from "react"

interface SheetProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  children?: React.ReactNode;
}

const Sheet = ({ open, onOpenChange, children }: SheetProps) => {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center"
      onClick={() => onOpenChange?.(false)}
    >
      <div className="absolute inset-0 bg-black/50" />
      <div className="relative w-full flex justify-center" onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>
  );
};

const SheetTrigger = ({ children, ...props }: any) => <button {...props}>{children}</button>

const SheetContent = ({ children, className = "", ...props }: any) => (
  <div
    className={`w-full sm:max-w-[600px] max-h-[90dvh] bg-white rounded-t-2xl flex flex-col overflow-hidden ${className}`}
    {...props}
  >
    {children}
  </div>
);

export { Sheet, SheetTrigger, SheetContent }
