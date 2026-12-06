import type { Payload } from 'payload'

import { relId } from '@/access'
import { completedIdsOf, lessonIdsOf, progressOf, teacherNameOf, testOf } from '@/lib/data/mappers'
import { continueStep, stepHref } from '@/lib/learn-path'
import { isTestPassed } from '@/lib/progress'
import { routes } from '@/lib/routes'
import type { Course, Enrollment, User } from '@/payload-types'

export type CourseViewer = 'guest' | 'student' | 'enrolled' | 'owner'

export type CourseDetail = {
  id: number
  title: string
  description: string
  teacherName: string
  lessons: { id: number; title: string; type: 'text' | 'video' }[]
  test: { questionCount: number; passingScore: number } | null
  viewer: CourseViewer
  learner: { progress: number; completedLessonIds: number[]; continueHref: string } | null
}

/** `null` для нечислового id, відсутнього курсу і курсу без доступу на читання (чернетка). */
export async function loadCourseForViewer(
  payload: Payload,
  user: User | null,
  id: string,
): Promise<{ course: Course; viewer: CourseViewer; enrollment: Enrollment | null } | null> {
  if (!/^\d+$/.test(id)) return null

  const course = await payload.findByID({
    collection: 'courses',
    id: Number(id),
    depth: 1,
    disableErrors: true,
    overrideAccess: false,
    user,
  })
  if (!course) return null

  let viewer: CourseViewer = 'guest'
  let enrollment: Enrollment | null = null
  if (user) {
    if (relId(course.owner) === user.id) {
      viewer = 'owner'
    } else {
      const { docs } = await payload.find({
        collection: 'enrollments',
        where: { and: [{ user: { equals: user.id } }, { course: { equals: course.id } }] },
        limit: 1,
        depth: 0,
        overrideAccess: false,
        user,
      })
      enrollment = docs[0] ?? null
      viewer = enrollment ? 'enrolled' : 'student'
    }
  }
  return { course, viewer, enrollment }
}

export async function getCourseDetail(
  payload: Payload,
  user: User | null,
  id: string,
): Promise<CourseDetail | null> {
  const loaded = await loadCourseForViewer(payload, user, id)
  if (!loaded) return null
  const { course, viewer, enrollment } = loaded

  const test = testOf(course)
  let learner: CourseDetail['learner'] = null
  if (viewer === 'enrolled' && enrollment) {
    const completedLessonIds = completedIdsOf(course, enrollment)
    const step = continueStep({
      lessonIds: lessonIdsOf(course).map(Number),
      completedIds: completedLessonIds,
      hasTest: Boolean(test),
      testPassed: test ? isTestPassed(enrollment.bestTestScore, test.passingScore) : false,
    })
    learner = {
      progress: progressOf(course, enrollment),
      completedLessonIds,
      continueHref: step ? stepHref(course.id, step) : routes.course(course.id),
    }
  }

  return {
    id: course.id,
    title: course.title,
    description: course.description ?? '',
    teacherName: teacherNameOf(course),
    lessons: (course.lessons?.docs ?? []).flatMap((lesson) =>
      typeof lesson === 'object' ? [{ id: lesson.id, title: lesson.title, type: lesson.type }] : [],
    ),
    test: test ? { questionCount: test.questions.length, passingScore: test.passingScore } : null,
    viewer,
    learner,
  }
}
