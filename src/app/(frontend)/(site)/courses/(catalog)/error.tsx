'use client'

import { RotateCw } from 'lucide-react'
import { useSearchParams } from 'next/navigation'

import { CatalogHeader } from '@/components/catalog-header'
import { CatalogSearch } from '@/components/catalog-search'
import { FormAlert } from '@/components/forms/form-alert'
import { Button } from '@/components/ui/button'
import { normalizeQuery } from '@/lib/catalog'

export default function CatalogError({ retry }: { error: unknown; retry: () => void }) {
  const query = normalizeQuery(useSearchParams().get('q') ?? undefined)
  return (
    <main className="mx-auto flex w-full max-w-[1200px] flex-col gap-8 px-6 pt-12 pb-18">
      <CatalogHeader search={<CatalogSearch query={query} />} />
      <FormAlert
        title="Не вдалося завантажити курси"
        description="Перевірте з’єднання з інтернетом і спробуйте ще раз."
        action={
          <Button type="button" variant="outline" onClick={() => retry()}>
            <RotateCw aria-hidden />
            Спробувати ще раз
          </Button>
        }
      />
    </main>
  )
}
