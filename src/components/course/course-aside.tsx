import { BookOpen, Clock, ListChecks } from 'lucide-react'
import Link from 'next/link'

import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import type { CourseViewer } from '@/lib/data/course'
import { routes } from '@/lib/routes'

export function CourseAside({
  lessonsLine,
  testLine,
  viewer,
}: {
  lessonsLine: string
  testLine: string | null
  viewer: CourseViewer
}) {
  return (
    <Card className="gap-5 rounded-xl p-6 shadow-sm">
      <ul className="flex flex-col gap-3.5 text-sm text-zinc-700">
        <li className="flex items-start gap-3">
          <BookOpen aria-hidden="true" className="size-[18px] shrink-0 text-muted-foreground" />
          <span>{lessonsLine}</span>
        </li>
        {testLine && (
          <li className="flex items-start gap-3">
            <ListChecks aria-hidden="true" className="size-[18px] shrink-0 text-muted-foreground" />
            <span>{testLine}</span>
          </li>
        )}
        <li className="flex items-start gap-3">
          <Clock aria-hidden="true" className="size-[18px] shrink-0 text-muted-foreground" />
          <span>Навчання у власному темпі</span>
        </li>
      </ul>
      {viewer === 'guest' && (
        <>
          <Separator />
          <div className="flex flex-col gap-3">
            <p className="text-sm text-zinc-600">
              Увійдіть, щоб записатися на курс і зберігати прогрес.
            </p>
            <Button asChild className="h-10 w-full">
              <Link href={routes.login}>Увійдіть, щоб записатися</Link>
            </Button>
            <p className="flex justify-center gap-1 text-[13px] text-muted-foreground">
              Немає облікового запису?
              <Link href={routes.register} className="font-medium text-primary">
                Зареєструватися
              </Link>
            </p>
          </div>
        </>
      )}
    </Card>
  )
}
