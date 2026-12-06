import { ValidationError, type Payload } from 'payload'

import type { QuizAttemptResult } from '@/components/forms/quiz-take-form'
import type { ActionResult } from '@/components/forms/types'
import type { QuizAnswer } from '@/lib/validation/quiz-take'
import type { User } from '@/payload-types'

const countOwn = async (payload: Payload, user: User, courseId: number) => {
  const { totalDocs } = await payload.count({
    collection: 'enrollments',
    where: { and: [{ user: { equals: user.id } }, { course: { equals: courseId } }] },
    overrideAccess: false,
    user,
  })
  return totalDocs
}

const findOwn = async (payload: Payload, user: User, courseId: number) => {
  const { docs } = await payload.find({
    collection: 'enrollments',
    where: { and: [{ user: { equals: user.id } }, { course: { equals: courseId } }] },
    limit: 1,
    depth: 0,
    overrideAccess: false,
    user,
  })
  return docs[0] ?? null
}

export async function enroll(
  payload: Payload,
  user: User,
  courseId: number,
): Promise<ActionResult<'already-enrolled' | 'unavailable'>> {
  try {
    if (await countOwn(payload, user, courseId)) return { ok: false, error: 'already-enrolled' }
    await payload.create({
      collection: 'enrollments',
      data: { user: user.id, course: courseId },
      overrideAccess: false,
      user,
    })
    return { ok: true }
  } catch (error) {
    // A racing double submit hits the unique index. A failing recount is just unknown.
    const enrolled = await countOwn(payload, user, courseId).catch(() => 0)
    if (enrolled) return { ok: false, error: 'already-enrolled' }
    if (error instanceof ValidationError) return { ok: false, error: 'unavailable' }
    return { ok: false, error: 'unknown' }
  }
}

export async function setLessonDone(
  payload: Payload,
  user: User,
  lessonId: number,
  done: boolean,
): Promise<ActionResult<'not-enrolled', { courseId: number; done: boolean }>> {
  try {
    const lesson = await payload.findByID({
      collection: 'lessons',
      id: lessonId,
      depth: 0,
      disableErrors: true,
      overrideAccess: false,
      user,
    })
    const courseId = lesson
      ? typeof lesson.course === 'object'
        ? lesson.course.id
        : lesson.course
      : null
    const enrolment = courseId ? await findOwn(payload, user, courseId) : null
    if (!lesson || !courseId || !enrolment) return { ok: false, error: 'not-enrolled' }

    const current = (enrolment.completedLessons ?? []).map((l) =>
      typeof l === 'object' ? l.id : l,
    )
    const has = current.includes(lessonId)
    if (has !== done) {
      await payload.update({
        collection: 'enrollments',
        id: enrolment.id,
        data: {
          completedLessons: done ? [...current, lessonId] : current.filter((id) => id !== lessonId),
        },
        overrideAccess: false,
        user,
      })
    }
    return { ok: true, courseId, done }
  } catch {
    return { ok: false, error: 'unknown' }
  }
}

export async function submitAttempt(
  payload: Payload,
  user: User,
  courseId: number,
  answers: QuizAnswer[],
): Promise<ActionResult<'not-enrolled', QuizAttemptResult>> {
  try {
    if (!(await countOwn(payload, user, courseId))) return { ok: false, error: 'not-enrolled' }

    const { docs } = await payload.find({
      collection: 'tests',
      where: { course: { equals: courseId } },
      limit: 1,
      depth: 0,
      overrideAccess: false,
      user,
    })
    const test = docs[0]
    if (!test) return { ok: false, error: 'unknown' }

    const attempt = await payload.create({
      collection: 'test-attempts',
      data: { user: user.id, test: test.id, answers },
      overrideAccess: false,
      user,
    })
    return {
      ok: true,
      score: attempt.score ?? 0,
      correct: attempt.correct ?? 0,
      total: attempt.total ?? 0,
    }
  } catch {
    return { ok: false, error: 'unknown' }
  }
}
