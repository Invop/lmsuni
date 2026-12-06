import { ChevronLeft, Circle, CircleCheck, ListChecks, Video } from 'lucide-react'
import Link from 'next/link'

import { Progress } from '@/components/ui/progress'
import { QUESTION_FORMS, countUk, formatPercent } from '@/lib/format'
import { cn } from 'cn'

const ITEM = 'flex gap-2.5 rounded-md p-2 text-sm leading-5'

export function LessonSidebar({
  courseTitle,
  courseHref,
  progress,
  lessons,
  currentLessonId = null,
  test = null,
}: {
  courseTitle: string
  courseHref: string
  progress: number | null
  lessons: { id: number; title: string; type: 'text' | 'video'; href: string; done: boolean }[]
  currentLessonId?: number | null
  test?: { href: string; questionCount: number; current: boolean } | null
}) {
  return (
    <aside
      aria-label="Навігація курсу"
      className="flex flex-col gap-5 border-r bg-zinc-50 px-3 py-5"
    >
      <div className="flex flex-col gap-3 px-2">
        <Link
          href={courseHref}
          className="inline-flex items-center gap-1 text-[13px] leading-5 text-zinc-600"
        >
          <ChevronLeft aria-hidden="true" className="size-3.5" />
          До курсу
        </Link>
        <div className="font-semibold">{courseTitle}</div>
        {progress !== null && (
          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between text-[13px] leading-5">
              <span className="text-muted-foreground">Прогрес курсу</span>
              <span className="font-semibold">{formatPercent(progress)}</span>
            </div>
            <Progress value={progress} aria-label="Прогрес курсу" className="h-2 bg-primary/15" />
          </div>
        )}
      </div>
      <nav aria-label="Уроки курсу">
        <ol className="m-0 flex list-none flex-col gap-0.5 p-0">
          {lessons.map((lesson, index) => {
            const current = lesson.id === currentLessonId
            return (
              <li key={lesson.id}>
                <Link
                  href={lesson.href}
                  aria-current={current ? 'page' : undefined}
                  className={cn(
                    ITEM,
                    'items-start',
                    current ? 'bg-primary/10 font-semibold text-indigo-900' : 'text-zinc-700',
                  )}
                >
                  {lesson.done ? (
                    <CircleCheck
                      role="img"
                      aria-label="Пройдено"
                      className="mt-px size-[18px] shrink-0 text-primary"
                    />
                  ) : (
                    <Circle
                      aria-hidden="true"
                      className="mt-px size-[18px] shrink-0 text-zinc-400"
                    />
                  )}
                  <span className="min-w-0 flex-1">
                    {index + 1}. {lesson.title}
                  </span>
                  {lesson.type === 'video' && (
                    <Video
                      role="img"
                      aria-label="Відео"
                      className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                    />
                  )}
                </Link>
              </li>
            )
          })}
          {test && (
            <li className="mt-1.5 border-t pt-2">
              <Link
                href={test.href}
                aria-current={test.current ? 'page' : undefined}
                className={cn(
                  ITEM,
                  'items-center font-medium',
                  test.current ? 'bg-primary/10 text-indigo-900' : 'text-zinc-700',
                )}
              >
                <ListChecks aria-hidden="true" className="size-[18px] shrink-0 text-primary" />
                <span className="flex-1">Тест</span>
                <span className="text-xs font-normal text-muted-foreground">
                  {countUk(test.questionCount, QUESTION_FORMS)}
                </span>
              </Link>
            </li>
          )}
        </ol>
      </nav>
    </aside>
  )
}
