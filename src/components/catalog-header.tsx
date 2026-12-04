import type { ReactNode } from 'react'

export function CatalogHeader({ search }: { search: ReactNode | null }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">Каталог курсів</h1>
        <p className="text-base text-muted-foreground">
          Обирайте курс і навчайтеся у власному темпі.
        </p>
      </div>
      {search}
    </div>
  )
}
