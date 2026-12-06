import { ChevronRight, Lock } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { cache } from 'react'

import { CourseAside } from '@/components/course/course-aside'
import { CourseSyllabus } from '@/components/course/course-syllabus'
import { NOT_FOUND_TITLE } from '@/components/not-found-main'
import { Alert, AlertTitle } from '@/components/ui/alert'
import { courseFacts } from '@/lib/course-facts'
import { getCourseDetail } from '@/lib/data/course'
import { getPayloadClient } from '@/lib/data/payload'
import { getCurrentUser } from '@/lib/data/session'
import { initials } from '@/lib/format'
import { routes } from '@/lib/routes'

const loadCourse = cache(async (id: string) => {
  const [payload, user] = await Promise.all([getPayloadClient(), getCurrentUser()])
  return getCourseDetail(payload, user, id)
})

export async function generateMetadata(props: PageProps<'/courses/[id]'>): Promise<Metadata> {
  const course = await loadCourse((await props.params).id)
  return { title: course ? course.title : NOT_FOUND_TITLE }
}

export default async function CoursePage(props: PageProps<'/courses/[id]'>) {
  const [{ id }, { locked: lockedParam }] = await Promise.all([props.params, props.searchParams])
  const course = await loadCourse(id)
  if (!course) notFound()
  const lockedKind = lockedParam === 'lesson' || lockedParam === 'test' ? lockedParam : null
  const enrolled = course.viewer === 'enrolled'
  const opens = enrolled || course.viewer === 'owner'
  const lessons = course.lessons.map((lesson) => ({
    ...lesson,
    ...(opens && { href: routes.lesson(course.id, lesson.id) }),
    ...(enrolled && { done: course.learner?.completedLessonIds.includes(lesson.id) ?? false }),
  }))
  const test = course.test && {
    ...course.test,
    ...(opens && { href: routes.test(course.id) }),
  }

  const { summary, lessonsLine, testLine } = courseFacts({
    lessonTypes: course.lessons.map((lesson) => lesson.type),
    test: course.test,
  })
  const locked =
    course.viewer === 'guest' || course.viewer === 'student' || course.viewer === 'teacher'

  return (
    <main className="mx-auto flex w-full max-w-[1200px] flex-col gap-8 px-6 pt-8 pb-20">
      <nav aria-label="Навігаційний ланцюжок" className="flex items-center gap-1.5 text-sm">
        <Link href={routes.catalog} className="text-zinc-600">
          Каталог
        </Link>
        <ChevronRight aria-hidden="true" className="size-3.5 text-muted-foreground" />
        <span aria-current="page" className="text-foreground">
          {course.title}
        </span>
      </nav>
      {lockedKind && (course.viewer === 'guest' || course.viewer === 'student') && (
        <Alert>
          <Lock aria-hidden="true" />
          <AlertTitle>
            {lockedKind === 'lesson'
              ? 'Запишіться, щоб відкрити урок'
              : 'Запишіться, щоб пройти тест'}
          </AlertTitle>
        </Alert>
      )}
      <div className="flex flex-wrap items-start gap-12">
        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-10">
          <div className="flex flex-col gap-5">
            <h1 className="text-[40px] leading-[48px] font-bold tracking-[-0.025em] text-balance">
              {course.title}
            </h1>
            {course.description && (
              <p className="max-w-[680px] text-lg text-pretty text-zinc-600">
                {course.description}
              </p>
            )}
            {course.teacherName && (
              <div className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className="flex size-10 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-indigo-800"
                >
                  {initials(course.teacherName)}
                </span>
                <div className="flex flex-col">
                  <span className="text-[15px] font-medium">{course.teacherName}</span>
                  <span className="text-[13px] text-muted-foreground">Викладач курсу</span>
                </div>
              </div>
            )}
          </div>
          <CourseSyllabus
            lessons={lessons}
            test={test}
            summary={summary}
            testLine={testLine}
            locked={locked}
          />
        </div>
        <aside className="max-w-[380px] flex-[1_1_320px]">
          <CourseAside
            courseId={course.id}
            lessonsLine={lessonsLine}
            testLine={testLine}
            viewer={course.viewer}
            asSuperAdmin={course.asSuperAdmin}
            learner={course.learner}
          />
        </aside>
      </div>
    </main>
  )
}
