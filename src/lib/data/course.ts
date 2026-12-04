import type { Payload } from 'payload'

import { relId } from '@/access'
import { teacherNameOf, testOf } from '@/lib/data/mappers'
import type { User } from '@/payload-types'

export type CourseViewer = 'guest' | 'student' | 'enrolled' | 'owner'

export type CourseDetail = {
  id: number
  title: string
  description: string
  teacherName: string
  lessons: { id: number; title: string; type: 'text' | 'video' }[]
  test: { questionCount: number; passingScore: number } | null
  viewer: CourseViewer
}

/** `null` для нечислового id, відсутнього курсу і курсу без доступу на читання (чернетка). */
export async function getCourseDetail(
  payload: Payload,
  user: User | null,
  id: string,
): Promise<CourseDetail | null> {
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
  if (user) {
    if (relId(course.owner) === user.id) {
      viewer = 'owner'
    } else {
      const { totalDocs } = await payload.count({
        collection: 'enrollments',
        where: { and: [{ user: { equals: user.id } }, { course: { equals: course.id } }] },
        overrideAccess: false,
        user,
      })
      viewer = totalDocs > 0 ? 'enrolled' : 'student'
    }
  }

  const test = testOf(course)
  return {
    id: course.id,
    title: course.title,
    description: course.description ?? '',
    teacherName: teacherNameOf(course),
    lessons: (course.lessons?.docs ?? []).flatMap((lesson) =>
      typeof lesson === 'object'
        ? [{ id: lesson.id, title: lesson.title, type: lesson.type }]
        : [],
    ),
    test: test ? { questionCount: test.questions.length, passingScore: test.passingScore } : null,
    viewer,
  }
}
