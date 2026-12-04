import { Check, LoaderCircle } from 'lucide-react'
import type { ReactNode } from 'react'

export function SuccessPanel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 py-4 text-center" role="status">
      <div className="flex size-12 items-center justify-center rounded-full bg-success-soft text-success-soft-foreground">
        <Check className="size-6" aria-hidden />
      </div>
      <h2 className="font-semibold">{title}</h2>
      <p className="text-sm text-muted-foreground">
        {children}{' '}
        <span className="inline-flex items-center gap-1.5">
          <LoaderCircle className="size-3.5 animate-spin" aria-hidden />
          Переходимо до кабінету…
        </span>
      </p>
    </div>
  )
}
