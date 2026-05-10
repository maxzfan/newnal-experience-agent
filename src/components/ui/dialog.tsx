import * as React from "react"
const Dialog = ({ children, ...props }: any) => <div {...props}>{children}</div>
const DialogTrigger = ({ children, ...props }: any) => <button {...props}>{children}</button>
const DialogContent = ({ children, ...props }: any) => <div className="fixed inset-0 z-50 bg-background/80 flex items-center justify-center" {...props}><div className="bg-white rounded-lg shadow-lg p-6 max-w-md">{children}</div></div>
export { Dialog, DialogTrigger, DialogContent }
