import { ChevronLeft } from 'lucide-react'
import Link from 'next/link'
import type { ComponentProps, ReactNode } from 'react'

import { LessonSidebar } from '@/components/lesson-sidebar'
import type { LearnContext } from '@/lib/data/learn-views'
import { routes } from '@/lib/routes'

type Current = { lessonId: number } | 'test'

export function sidebarProps(
  ctx: LearnContext,
  current: Current,
): ComponentProps<typeof LessonSidebar> {
  return {
    courseTitle: ctx.course.title,
    courseHref: routes.course(ctx.course.id),
    progress: ctx.progress,
    currentLessonId: current === 'test' ? null : current.lessonId,
    lessons: ctx.lessons.map((lesson) => ({
      ...lesson,
      href: routes.lesson(ctx.course.id, lesson.id),
    })),
    test: ctx.test && {
      href: routes.test(ctx.course.id),
      questionCount: ctx.test.questionCount,
      current: current === 'test',
    },
  }
}

export function LearnShell({
  ctx,
  current,
  children,
}: {
  ctx: LearnContext
  current: Current
  children: ReactNode
}) {
  return (
    <div className="mx-auto flex w-full max-w-[1200px] flex-1">
      <div className="hidden w-[288px] shrink-0 lg:flex lg:flex-col [&>aside]:flex-1">
        <LessonSidebar {...sidebarProps(ctx, current)} />
      </div>
      <main className="min-w-0 flex-1 px-6 pt-8 pb-20 lg:px-12">
        <div className="mx-auto flex max-w-[720px] flex-col gap-8">
          <Link
            href={routes.course(ctx.course.id)}
            className="inline-flex items-center gap-1 text-[13px] text-zinc-600 lg:hidden"
          >
            <ChevronLeft aria-hidden="true" className="size-3.5" />
            До курсу
          </Link>
          {children}
        </div>
      </main>
    </div>
  )
}
