import { ChevronLeft, ChevronRight } from 'lucide-react'
import Link from 'next/link'

import { Button } from '@/components/ui/button'

export function LessonPager({
  prevHref,
  nextHref,
}: {
  prevHref: string | null
  nextHref: string | null
}) {
  return (
    <div className="flex gap-2">
      {prevHref ? (
        <Button asChild variant="outline">
          <Link href={prevHref}>
            <ChevronLeft aria-hidden="true" />
            Попередній
          </Link>
        </Button>
      ) : (
        <Button variant="outline" disabled>
          <ChevronLeft aria-hidden="true" />
          Попередній
        </Button>
      )}
      {nextHref ? (
        <Button asChild>
          <Link href={nextHref}>
            Наступний
            <ChevronRight aria-hidden="true" />
          </Link>
        </Button>
      ) : (
        <Button disabled>
          Наступний
          <ChevronRight aria-hidden="true" />
        </Button>
      )}
    </div>
  )
}
