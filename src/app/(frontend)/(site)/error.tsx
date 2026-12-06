'use client'

import { ErrorState } from '@/components/error-state'

/** Помилка на сторінці сайту: хедер лишається. */
export default function SiteError({ retry }: { error: unknown; retry: () => void }) {
  return <ErrorState retry={retry} />
}
