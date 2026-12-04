import { SearchX } from 'lucide-react'

import { EmptyState } from '@/components/empty-state'
import { routes } from '@/lib/routes'

export default function CourseNotFound() {
  return (
    <main className="mx-auto w-full max-w-[1200px] px-6 pt-12 pb-18">
      <EmptyState
        icon={SearchX}
        variant="outline"
        title="Сторінку не знайдено"
        text="Можливо, курс ще не опубліковано або адреса неправильна."
        action={{ label: 'До каталогу', href: routes.catalog }}
      />
    </main>
  )
}
