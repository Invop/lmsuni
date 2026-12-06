import { SearchX } from 'lucide-react'

import { EmptyState } from '@/components/empty-state'
import { routes } from '@/lib/routes'

export const NOT_FOUND_TITLE = 'Сторінку не знайдено'

/** 404 сайту: і для неіснуючої адреси, і для курсу, якого не видно. */
export function NotFoundMain() {
  return (
    <main className="mx-auto w-full max-w-[1200px] px-6 pt-12 pb-18">
      <EmptyState
        icon={SearchX}
        title={NOT_FOUND_TITLE}
        text="Можливо, курс ще не опубліковано або адреса неправильна."
        action={{ label: 'До каталогу', href: routes.catalog }}
      />
    </main>
  )
}
