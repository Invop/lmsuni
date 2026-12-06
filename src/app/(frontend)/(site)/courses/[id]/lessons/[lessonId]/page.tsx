import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { cache } from 'react'

import { LearnShell } from '@/components/learn/learn-shell'
import { LessonContent } from '@/components/learn/lesson-content'
import { LessonPager } from '@/components/learn/lesson-pager'
import { MarkDoneButton } from '@/components/learn/mark-done-button'
import { OwnerPreviewNote } from '@/components/learn/owner-preview-note'
import { NOT_FOUND_TITLE } from '@/components/not-found-main'
import { getLessonView } from '@/lib/data/learn-views'
import { getPayloadClient } from '@/lib/data/payload'
import { getCurrentUser } from '@/lib/data/session'
import { routes } from '@/lib/routes'

const loadLesson = cache(async (courseId: string, lessonId: string) => {
  const [payload, user] = await Promise.all([getPayloadClient(), getCurrentUser()])
  return getLessonView(payload, user, courseId, lessonId)
})

export async function generateMetadata(
  props: PageProps<'/courses/[id]/lessons/[lessonId]'>,
): Promise<Metadata> {
  const { id, lessonId } = await props.params
  const access = await loadLesson(id, lessonId)
  if (access.kind === 'open') return { title: access.view.lesson.title }
  return access.kind === 'not-found' ? { title: NOT_FOUND_TITLE } : {}
}

export default async function LessonPage(props: PageProps<'/courses/[id]/lessons/[lessonId]'>) {
  const { id, lessonId } = await props.params
  const access = await loadLesson(id, lessonId)
  if (access.kind === 'not-found') notFound()
  if (access.kind === 'locked') {
    redirect(access.viewer === 'teacher' ? routes.course(id) : routes.courseLocked(id, 'lesson'))
  }
  const view = access.view

  return (
    <LearnShell ctx={view} current={{ lessonId: view.lesson.id }}>
      <header className="flex flex-col gap-2">
        <p className="text-sm text-muted-foreground">
          Урок {view.index + 1} з {view.lessons.length}
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-balance">{view.lesson.title}</h1>
      </header>
      <LessonContent lesson={view.lesson} />
      <footer className="flex flex-wrap items-center justify-between gap-3 border-t pt-6">
        {view.preview ? (
          <OwnerPreviewNote
            courseId={view.course.id}
            text="Це перегляд уроку. Позначки й прогрес бачать лише студенти."
          />
        ) : (
          <MarkDoneButton lessonId={view.lesson.id} done={view.done} />
        )}
        <LessonPager prevHref={view.prevHref} nextHref={view.nextHref} />
      </footer>
    </LearnShell>
  )
}
