import type { Payload } from 'payload'

import { LESSON_ORDER_FIELD } from '@/collections/Lessons'
import type { User } from '@/payload-types'

export const STUDENT_PASSWORD = 'password123'

export async function createStudent(
  payload: Payload,
  tag: string,
): Promise<{ user: User; email: string; password: string }> {
  const email = `e2e-${tag}-${Date.now()}@lms.local`
  const user = await payload.create({
    collection: 'users',
    data: { email, password: STUDENT_PASSWORD, name: 'Тестовий Студент', role: 'user' },
    overrideAccess: true,
  })
  return { user, email, password: STUDENT_PASSWORD }
}

export async function removeStudent(payload: Payload, userId: number): Promise<void> {
  const where = { user: { equals: userId } }
  await payload.delete({ collection: 'test-attempts', where, overrideAccess: true })
  await payload.delete({ collection: 'enrollments', where, overrideAccess: true })
  await payload.delete({ collection: 'users', id: userId, overrideAccess: true })
}

export async function enrollAs(
  payload: Payload,
  userId: number,
  courseId: number,
  completedLessonIds: number[] = [],
): Promise<void> {
  await payload.create({
    collection: 'enrollments',
    data: { user: userId, course: courseId, completedLessons: completedLessonIds },
    overrideAccess: true,
  })
}

export async function seededCourse(
  payload: Payload,
  title: string,
): Promise<{ id: number; lessonIds: number[] }> {
  const { docs } = await payload.find({
    collection: 'courses',
    where: { title: { equals: title } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  if (!docs[0]) throw new Error(`Seed course «${title}» is missing`)
  const lessons = await payload.find({
    collection: 'lessons',
    where: { course: { equals: docs[0].id } },
    sort: LESSON_ORDER_FIELD,
    limit: 0,
    depth: 0,
    overrideAccess: true,
  })
  return { id: docs[0].id, lessonIds: lessons.docs.map((l) => l.id) }
}
