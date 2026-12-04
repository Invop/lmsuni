import { X } from 'lucide-react'
import type { ReactNode } from 'react'

import { Button } from '@/components/ui/button'

/** A static Sheet look for showcase columns (first used by F5): left-rounded side panel. */
export function SheetFrame({
  title,
  description,
  children,
}: {
  title: string
  description: string
  children: ReactNode
}) {
  return (
    <aside
      role="dialog"
      aria-label={title}
      className="flex flex-col rounded-l-xl rounded-r-none border bg-card shadow-[-8px_0_28px_rgba(9,9,11,0.1)]"
    >
      <div className="flex items-start justify-between gap-3 border-b px-6 py-5">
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
      <div className="px-6 py-5">{children}</div>
    </aside>
  )
}
