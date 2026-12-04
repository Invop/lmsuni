import { X } from 'lucide-react'
import type { ReactNode } from 'react'

import { Button } from '@/components/ui/button'

/** A static Dialog look for showcase columns: the form inside stays real. */
export function DialogFrame({
  title,
  description,
  children,
}: {
  title: string
  description: string
  children: ReactNode
}) {
  return (
    <div
      role="dialog"
      aria-label={title}
      className="flex flex-col gap-5 rounded-xl border bg-card p-6 shadow-[0_12px_32px_rgba(9,9,11,0.12)]"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1.5">
          <h3 className="text-lg font-semibold tracking-tight">{title}</h3>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon-lg"
          aria-label="Закрити"
          className="-mt-1.5 -mr-2 size-8 shrink-0"
        >
          <X aria-hidden />
        </Button>
      </div>
      {children}
    </div>
  )
}
