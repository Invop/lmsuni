'use client'

import { useRouter } from 'next/navigation'
import { useTransition } from 'react'

import { CatalogSearchField } from '@/components/forms/catalog-search-field'
import { catalogHref } from '@/lib/catalog'
import { routes } from '@/lib/routes'

export function CatalogSearch({ query }: { query: string }) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  function onSearch(q: string) {
    // No page in the href: a new query always starts on page 1.
    startTransition(() => router.replace(catalogHref({ q }), { scroll: false }))
  }

  return (
    <CatalogSearchField
      value={query}
      onSearch={onSearch}
      pending={isPending}
      name="q"
      action={routes.catalog}
    />
  )
}
