export const CATALOG_PAGE_SIZE = 12

type RawParam = string | string[] | undefined

function first(raw: RawParam): string | undefined {
  return Array.isArray(raw) ? raw[0] : raw
}

export function normalizeQuery(raw: RawParam): string {
  return (first(raw) ?? '').trim()
}

export function parsePage(raw: RawParam): number {
  const value = first(raw)
  if (value === undefined || !/^\d+$/.test(value)) return 1
  const page = Number(value)
  return page > 0 ? page : 1
}

// Lower-cases (Cyrillic-aware) and maps every apostrophe variant (U+0027, U+0060, U+2018,
// U+2019, U+02BC) to U+0027. The mapping keeps the string length, so match offsets stay valid.
export function foldForSearch(s: string): string {
  return s.toLocaleLowerCase('uk').replace(/['`‘’ʼ]/g, "'")
}

// Filtered in JS on purpose: SQLite LIKE folds case for ASCII only, not Cyrillic.
export function filterByTitle<T extends { title: string }>(
  items: readonly T[],
  query: string,
): T[] {
  const needle = foldForSearch(query.trim())
  if (!needle) return [...items]
  return items.filter((item) => foldForSearch(item.title).includes(needle))
}

export type Paginated<T> = { items: T[]; page: number; totalPages: number; total: number }

export function paginate<T>(
  items: readonly T[],
  page: number,
  size: number = CATALOG_PAGE_SIZE,
): Paginated<T> {
  const total = items.length
  const totalPages = Math.max(1, Math.ceil(total / size))
  const current = Math.min(Math.max(1, page), totalPages)
  const start = (current - 1) * size
  return { items: items.slice(start, start + size), page: current, totalPages, total }
}

export function catalogHref(params: { q?: string; page?: number }): string {
  const search = new URLSearchParams()
  const q = params.q?.trim()
  if (q) search.set('q', q)
  if (params.page !== undefined && params.page > 1) search.set('page', String(params.page))
  const qs = search.toString()
  return qs ? `/courses?${qs}` : '/courses'
}
