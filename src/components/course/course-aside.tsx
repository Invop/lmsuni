import { ArrowRight, BookOpen, Check, Clock, ListChecks } from 'lucide-react'
import Link from 'next/link'

import { ProgressBlock } from '@/components/course-card'
import { EnrollPanel } from '@/components/course/enroll-panel'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import type { CourseDetail, CourseViewer } from '@/lib/data/course'
import { routes } from '@/lib/routes'

export function CourseAside({
  courseId,
  lessonsLine,
  testLine,
  viewer,
  asSuperAdmin = false,
  learner,
}: {
  courseId: number
  lessonsLine: string
  testLine: string | null
  viewer: CourseViewer
  asSuperAdmin?: boolean
  learner: CourseDetail['learner']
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
      {(viewer === 'student' || viewer === 'enrolled') && (
        <>
          <Separator />
          {/* One slot for both states, so the panel survives the refresh after enrolling. */}
          <EnrollPanel courseId={courseId} enrolled={viewer === 'enrolled'}>
            <div className="flex flex-col gap-4">
              <p className="flex items-center gap-2 text-sm font-medium">
                <Check aria-hidden="true" className="size-4 text-primary" />
                Ви записані на курс
              </p>
              {learner && (
                <>
                  <ProgressBlock progress={learner.progress} label="Ваш прогрес" />
                  <Button asChild className="h-10 w-full">
                    <Link href={learner.continueHref}>
                      Продовжити навчання
                      <ArrowRight aria-hidden="true" />
                    </Link>
                  </Button>
                </>
              )}
            </div>
          </EnrollPanel>
        </>
      )}
      {viewer === 'teacher' && (
        <>
          <Separator />
          <p className="text-sm text-zinc-600">Викладачі не записуються на курси.</p>
        </>
      )}
      {viewer === 'owner' && (
        <>
          <Separator />
          <div className="flex flex-col gap-3">
            <p className="text-sm text-zinc-600">
              {asSuperAdmin ? 'Ви переглядаєте курс як суперадмін.' : 'Це ваш курс.'}
            </p>
            <Button asChild className="h-10 w-full">
              <Link href={routes.courseEditor(courseId)}>Редагувати курс</Link>
            </Button>
          </div>
        </>
      )}
    </Card>
  )
}
