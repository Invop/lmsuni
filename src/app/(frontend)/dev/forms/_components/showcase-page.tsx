import Link from 'next/link'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { routes } from '@/lib/routes'

import type { FormEntry } from '../_lib/registry'
import { RulesTable } from './rules-table'

export function ShowcasePage({ entry }: { entry: FormEntry }) {
  const { Showcase } = entry
  return (
    <main className="min-h-dvh bg-zinc-50 p-10 text-foreground">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div className="flex max-w-[860px] flex-col gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline" className="font-mono">
              {entry.code}
            </Badge>
            <span className="font-mono text-[13px] text-zinc-600">
              {[entry.pageWhere ?? entry.where, entry.signature, entry.schema]
                .filter(Boolean)
                .join(' · ')}
            </span>
          </div>
          <h1 className="text-3xl font-bold tracking-tight">{entry.title}</h1>
          <p className="text-[15px] leading-relaxed text-zinc-600">{entry.intro}</p>
        </div>
        <Button variant="outline" asChild>
          <Link href={routes.devForms}>← Усі форми</Link>
        </Button>
      </header>
      <div className="grid items-start gap-5 [grid-template-columns:repeat(auto-fill,minmax(340px,1fr))]">
        <Showcase />
      </div>
      <div className="mt-10">
        <RulesTable entry={entry} />
      </div>
    </main>
  )
}
