'use client'

import { CircleAlert, RotateCw } from 'lucide-react'
import { useSearchParams } from 'next/navigation'

import { CatalogHeader } from '@/components/catalog-header'
import { CatalogSearch } from '@/components/catalog-search'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { normalizeQuery } from '@/lib/catalog'

export default function CatalogError({ retry }: { error: unknown; retry: () => void }) {
  const query = normalizeQuery(useSearchParams().get('q') ?? undefined)
  return (
    <main className="mx-auto flex w-full max-w-[1200px] flex-col gap-8 px-6 pt-12 pb-18">
      <CatalogHeader search={<CatalogSearch query={query} />} />
      <Alert variant="destructive" className="flex items-start gap-3 p-4">
        <CircleAlert aria-hidden className="mt-px size-[18px] shrink-0 translate-y-0" />
        <div className="flex flex-1 flex-col gap-1">
          <AlertTitle>Не вдалося завантажити курси</AlertTitle>
          <AlertDescription>Перевірте з’єднання з інтернетом і спробуйте ще раз.</AlertDescription>
        </div>
        <Button type="button" variant="outline" className="shrink-0" onClick={() => retry()}>
          <RotateCw aria-hidden />
          Спробувати ще раз
        </Button>
      </Alert>
    </main>
  )
}
