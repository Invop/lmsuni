import { Library, SearchX } from 'lucide-react'
import type { Metadata } from 'next'

import { CatalogHeader } from '@/components/catalog-header'
import { CatalogSearch } from '@/components/catalog-search'
import { CourseCard } from '@/components/course-card'
import { EmptyState } from '@/components/empty-state'
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination'
import { catalogHref, normalizeQuery, parsePage } from '@/lib/catalog'
import { getCatalog } from '@/lib/data/catalog'
import { getPayloadClient } from '@/lib/data/payload'
import { getCurrentUser } from '@/lib/data/session'
import { COURSE_FORMS, countUk } from '@/lib/format'
import { routes } from '@/lib/routes'

export const metadata: Metadata = { title: 'Каталог курсів' }

const DISABLED = 'pointer-events-none text-zinc-400'

function CatalogPagination({
  q,
  page,
  totalPages,
}: {
  q: string
  page: number
  totalPages: number
}) {
  const first = page <= 1
  const last = page >= totalPages
  return (
    <Pagination aria-label="Сторінки каталогу">
      <PaginationContent>
        <PaginationItem>
          <PaginationPrevious
            text="Попередня"
            aria-label="Попередня сторінка"
            {...(first
              ? { 'aria-disabled': true, className: DISABLED }
              : { href: catalogHref({ q, page: page - 1 }) })}
          />
        </PaginationItem>
        {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
          <PaginationItem key={n}>
            <PaginationLink
              href={catalogHref({ q, page: n })}
              isActive={n === page}
              aria-label={`Сторінка ${n}`}
            >
              {n}
            </PaginationLink>
          </PaginationItem>
        ))}
        <PaginationItem>
          <PaginationNext
            text="Наступна"
            aria-label="Наступна сторінка"
            {...(last
              ? { 'aria-disabled': true, className: DISABLED }
              : { href: catalogHref({ q, page: page + 1 }) })}
          />
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  )
}

export default async function CatalogPage(props: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const sp = await props.searchParams
  const q = normalizeQuery(sp.q)
  const [payload, user] = await Promise.all([getPayloadClient(), getCurrentUser()])
  const catalog = await getCatalog(payload, user, { q, page: parsePage(sp.page) })

  return (
    <main className="mx-auto flex w-full max-w-[1200px] flex-col gap-8 px-6 pt-12 pb-18">
      <CatalogHeader search={catalog.catalogEmpty ? null : <CatalogSearch query={q} />} />
      {catalog.catalogEmpty ? (
        <EmptyState
          icon={Library}
          title="Каталог поки порожній"
          text="Щойно викладачі опублікують перші курси, вони з’являться тут."
        />
      ) : catalog.total === 0 ? (
        <EmptyState
          icon={SearchX}
          variant="outline"
          title={`Нічого не знайдено за запитом «${q}»`}
          text="Перевірте написання або спробуйте коротший запит — пошук іде за назвою курсу."
          action={{ label: 'Скинути пошук', href: routes.catalog }}
        />
      ) : (
        <>
          {q !== '' && (
            <p className="-mt-2 text-sm text-zinc-600">
              {`Знайдено ${countUk(catalog.total, COURSE_FORMS)} за запитом «${q}»`}
            </p>
          )}
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {catalog.cards.map(({ id, ...card }) => (
              <CourseCard key={id} {...card} href={routes.course(id)} />
            ))}
          </div>
          {catalog.totalPages > 1 && (
            <CatalogPagination q={q} page={catalog.page} totalPages={catalog.totalPages} />
          )}
        </>
      )}
    </main>
  )
}
