'use client'

import { useId, useState, type ReactNode } from 'react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

/** One of the five states. A live column remounts its children on «Скинути». */
export function StateColumn({
  n,
  label,
  live,
  tip,
  children,
}: {
  n: number | string
  label: string
  live?: boolean
  tip?: string
  children: ReactNode
}) {
  const id = useId()
  const [resets, setResets] = useState(0)

  return (
    <section aria-labelledby={id} className="flex min-w-0 flex-col gap-3">
      <div className="flex min-h-8 flex-wrap items-center gap-2">
        <span
          aria-hidden
          className="inline-flex size-6 flex-none items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary"
        >
          {n}
        </span>
        <h2 id={id} className="text-sm font-semibold">
          {label}
        </h2>
        {live ? (
          <>
            <Badge className="bg-primary/10 text-primary">жива</Badge>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="ml-auto"
              onClick={() => setResets((r) => r + 1)}
            >
              Скинути
            </Button>
          </>
        ) : null}
      </div>
      {tip ? <p className="text-[13px] text-muted-foreground">{tip}</p> : null}
      <div key={resets} className="flex flex-col gap-3">
        {children}
      </div>
    </section>
  )
}

/** An item inside a column, with an optional caption («а) …», «Діалог закрито …»). */
export function ColumnItem({ caption, children }: { caption?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      {caption ? <p className="text-xs font-semibold text-zinc-600">{caption}</p> : null}
      {children}
    </div>
  )
}
