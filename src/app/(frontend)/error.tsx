'use client'

import { ErrorState } from '@/components/error-state'

/** Помилка в layout-і сайту (зокрема хедері) або на /dev: без хедера. */
export default function FrontendError({ retry }: { error: unknown; retry: () => void }) {
  return <ErrorState retry={retry} />
}
