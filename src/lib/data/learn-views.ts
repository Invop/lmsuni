import type { Payload } from 'payload'

import type { QuizTakeQuestion } from '@/components/forms/quiz-take-form'
import { loadCourseForViewer } from '@/lib/data/course'
import {
  completedIdsOf,
  lessonIdsOf,
  progressOf,
  testOf,
  toQuizQuestions,
} from '@/lib/data/mappers'
import { lessonNeighbours, stepHref } from '@/lib/learn-path'
import { parseVideoUrl } from '@/lib/video'
import type { Course, Enrollment, Lesson, User } from '@/payload-types'

export type LearnLesson = { id: number; title: string; type: 'text' | 'video'; done: boolean }

export type LearnContext = {
  course: { id: number; title: string }
  lessons: LearnLesson[]
  test: { questionCount: number; passingScore: number } | null
  progress: number | null
  bestTestScore: number | null
  preview: boolean
}

export type LearnAccess<T> =
  | { kind: 'not-found' }
  | { kind: 'locked'; viewer: 'guest' | 'student' | 'teacher' }
  | { kind: 'open'; view: T }

export type LessonView = LearnContext & {
  lesson: {
    id: number
    title: string
    type: 'text' | 'video'
    content: Lesson['content']
    videoEmbedUrl: string | null
    videoDescription: string
  }
  index: number
  done: boolean
  prevHref: string | null
  nextHref: string | null
}

export type TestView = LearnContext & {
  questions: QuizTakeQuestion[]
  passingScore: number
  asSuperAdmin: boolean
}

/** Власник бачить уроки й тест лише для перегляду: без прогресу, позначок і результатів. */
const contextOf = (course: Course, enrollment: Enrollment | null): LearnContext => {
  const test = testOf(course)
  const done = new Set(enrollment ? completedIdsOf(course, enrollment) : [])
  return {
    course: { id: course.id, title: course.title },
    lessons: (course.lessons?.docs ?? []).flatMap((lesson) =>
      typeof lesson === 'object'
        ? [{ id: lesson.id, title: lesson.title, type: lesson.type, done: done.has(lesson.id) }]
        : [],
    ),
    test: test ? { questionCount: test.questions.length, passingScore: test.passingScore } : null,
    progress: enrollment ? progressOf(course, enrollment) : null,
    bestTestScore: enrollment?.bestTestScore ?? null,
    preview: enrollment === null,
  }
}

export async function getLessonView(
  payload: Payload,
  user: User | null,
  courseId: string,
  lessonId: string,
): Promise<LearnAccess<LessonView>> {
  const loaded = await loadCourseForViewer(payload, user, courseId)
  if (!loaded || !/^\d+$/.test(lessonId)) return { kind: 'not-found' }
  const { course, viewer, enrollment } = loaded

  const lessonIds = lessonIdsOf(course).map(Number)
  const id = Number(lessonId)
  const index = lessonIds.indexOf(id)
  if (index === -1) return { kind: 'not-found' }
  if (viewer !== 'owner' && (viewer !== 'enrolled' || !enrollment)) {
    return { kind: 'locked', viewer: viewer === 'enrolled' ? 'student' : viewer }
  }

  // depth 1 fills rich-text upload nodes (Media is public); the view maps fields one by one.
  const lesson = await payload.findByID({
    collection: 'lessons',
    id,
    depth: 1,
    // the nested course read selects only its title, so it runs no joins (students included)
    populate: { courses: { title: true } },
    disableErrors: true,
    overrideAccess: false,
    user,
  })
  if (!lesson) return { kind: 'not-found' }

  const context = contextOf(course, viewer === 'owner' ? null : enrollment)
  const { prev, next } = lessonNeighbours(lessonIds, id, Boolean(context.test))
  return {
    kind: 'open',
    view: {
      ...context,
      lesson: {
        id: lesson.id,
        title: lesson.title,
        type: lesson.type,
        content: lesson.content,
        videoEmbedUrl: parseVideoUrl(lesson.videoUrl)?.embedUrl ?? null,
        videoDescription: lesson.videoDescription ?? '',
      },
      index,
      done: context.lessons[index]?.done ?? false,
      prevHref: prev ? stepHref(course.id, prev) : null,
      nextHref: next ? stepHref(course.id, next) : null,
    },
  }
}

export async function getTestView(
  payload: Payload,
  user: User | null,
  courseId: string,
): Promise<LearnAccess<TestView>> {
  const loaded = await loadCourseForViewer(payload, user, courseId)
  if (!loaded) return { kind: 'not-found' }
  const { course, viewer, enrollment, asSuperAdmin } = loaded

  const test = testOf(course)
  if (!test) return { kind: 'not-found' }
  if (viewer !== 'owner' && (viewer !== 'enrolled' || !enrollment)) {
    return { kind: 'locked', viewer: viewer === 'enrolled' ? 'student' : viewer }
  }

  return {
    kind: 'open',
    view: {
      ...contextOf(course, viewer === 'owner' ? null : enrollment),
      questions: toQuizQuestions(test),
      passingScore: test.passingScore,
      asSuperAdmin,
    },
  }
}
