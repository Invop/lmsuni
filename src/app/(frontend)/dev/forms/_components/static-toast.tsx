import { CircleCheck } from 'lucide-react'
import type { ReactNode } from 'react'

/** A static replica of the success toast: showcase columns never fire real toasts. */
export function StaticToast({ children }: { children: ReactNode }) {
  return (
    <div
      role="status"
      className="flex items-center gap-2.5 rounded-[10px] border bg-card px-4 py-3 text-sm font-medium shadow-md"
    >
      <CircleCheck className="size-4 text-success-soft-foreground" aria-hidden />
      {children}
    </div>
  )
}
