import { Search } from 'lucide-react'

import { CatalogHeader } from '@/components/catalog-header'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'

function SkeletonCard() {
  return (
    <div className="flex h-[224px] flex-col gap-3 rounded-xl border bg-white p-6">
      <Skeleton className="h-4 w-[78%]" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-[86%]" />
      <Skeleton className="h-4 w-[40%]" />
      <div className="mt-auto flex items-center justify-between border-t border-zinc-100 pt-3">
        <Skeleton className="h-4 w-[30%]" />
        <Skeleton className="h-[22px] w-12" />
      </div>
    </div>
  )
}

export default function CatalogLoading() {
  return (
    <main className="mx-auto flex w-full max-w-[1200px] flex-col gap-8 px-6 pt-12 pb-18">
      <CatalogHeader
        search={
          <div className="relative w-[360px] max-w-full">
            <Search
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-zinc-400"
            />
            <Input
              disabled
              aria-label="Пошук за назвою курсу"
              placeholder="Пошук за назвою курсу"
              className="h-10 pr-10 pl-9"
            />
          </div>
        }
      />
      <div aria-busy="true" className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <SkeletonCard key={i} />
        ))}
      </div>
    </main>
  )
}
