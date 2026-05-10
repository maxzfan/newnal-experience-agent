import * as React from "react"
const Tabs = ({ children, ...props }: any) => <div {...props}>{children}</div>
const TabsList = ({ children, ...props }: any) => <div className="inline-flex rounded-lg border" {...props}>{children}</div>
const TabsTrigger = ({ children, ...props }: any) => <button className="rounded px-3 py-2 text-sm font-medium hover:bg-muted" {...props}>{children}</button>
const TabsContent = ({ children, ...props }: any) => <div {...props}>{children}</div>
export { Tabs, TabsList, TabsTrigger, TabsContent }
