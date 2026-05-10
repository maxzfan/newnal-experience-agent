import * as React from "react"
const Sheet = ({ children, ...props }: any) => <div {...props}>{children}</div>
const SheetTrigger = ({ children, ...props }: any) => <button {...props}>{children}</button>
const SheetContent = ({ children, ...props }: any) => <div className="fixed right-0 top-0 h-screen w-3/4 bg-white shadow-lg p-6" {...props}>{children}</div>
export { Sheet, SheetTrigger, SheetContent }
