import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import config from '@/payload.config'
import { enroll, setLessonDone, submitAttempt } from '@/lib/data/learn-writes'
import type { QuizAnswer } from '@/lib/validation/quiz-take'
import type { User } from '@/payload-types'

import { createStudent, removeStudent, seededCourse } from '../helpers/student'

let payload: Payload
let s: User
let outsider: User
let js: { id: number; lessonIds: number[] }
let ux: { id: number; lessonIds: number[] }
let draftId: number
let allCorrect: QuizAnswer[]
let oneWrong: QuizAnswer[]

const enrolmentOf = async (userId: number, courseId: number) => {
  const { docs } = await payload.find({
    collection: 'enrollments',
    where: { and: [{ user: { equals: userId } }, { course: { equals: courseId } }] },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  return docs[0]
}
const completedOf = async (userId: number, courseId: number) =>
  ((await enrolmentOf(userId, courseId))?.completedLessons ?? []) as number[]
const bestOf = async (userId: number, courseId: number) =>
  (await enrolmentOf(userId, courseId))?.bestTestScore

beforeAll(async () => {
  payload = await getPayload({ config })
  js = await seededCourse(payload, 'Основи JavaScript')
  ux = await seededCourse(payload, 'Вступ до UX-дизайну')
  draftId = (await seededCourse(payload, 'Python для аналізу даних')).id
  s = (await createStudent(payload, 'writes')).user
  outsider = (await createStudent(payload, 'outsider')).user

  const { docs } = await payload.find({
    collection: 'tests',
    where: { course: { equals: js.id } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  allCorrect = (docs[0].questions ?? []).map((q) => ({
    questionId: q.id!,
    optionId: q.options!.find((o) => o.isCorrect)!.id!,
  }))
  oneWrong = allCorrect.map((a, i, all) => {
    if (i !== all.length - 1) return a
    const q = docs[0].questions![i]
    return { ...a, optionId: q.options!.find((o) => !o.isCorrect)!.id! }
  })
})

afterAll(async () => {
  // Remove each throwaway student on its own, so one failure does not leak the other.
  const errors: unknown[] = []
  for (const user of [s, outsider]) {
    if (!user) continue
    try {
      await removeStudent(payload, user.id)
    } catch (error) {
      errors.push(error)
    }
  }
  if (errors.length) throw new AggregateError(errors, 'Could not remove throwaway students')
})

describe('learn writes', () => {
  it('enrols once; the second call reports already-enrolled', async () => {
    expect(await enroll(payload, s, js.id)).toEqual({ ok: true })
    expect(await enroll(payload, s, js.id)).toEqual({ ok: false, error: 'already-enrolled' })
  })

  it('a draft or missing course is unavailable', async () => {
    expect(await enroll(payload, s, draftId)).toEqual({ ok: false, error: 'unavailable' })
    expect(await enroll(payload, s, 999999)).toEqual({ ok: false, error: 'unavailable' })
  })

  it('a database error while enrolling is unknown, not a rejection', async () => {
    const broken: Payload = Object.create(payload, {
      count: { value: () => Promise.reject(new Error('SQLITE_BUSY')) },
    })
    await expect(enroll(broken, outsider, js.id)).resolves.toEqual({ ok: false, error: 'unknown' })
    expect(await enrolmentOf(outsider.id, js.id)).toBeUndefined()
  })

  it('marking done is idempotent and reversible', async () => {
    const [l0] = js.lessonIds
    expect(await setLessonDone(payload, s, l0, true)).toEqual({
      ok: true,
      courseId: js.id,
      done: true,
    })
    await setLessonDone(payload, s, l0, true)
    expect(await completedOf(s.id, js.id)).toEqual([l0])
    expect(await setLessonDone(payload, s, l0, false)).toEqual({
      ok: true,
      courseId: js.id,
      done: false,
    })
    expect(await completedOf(s.id, js.id)).toEqual([])
  })

  it('an outsider can neither mark lessons nor submit the test', async () => {
    expect(await setLessonDone(payload, outsider, js.lessonIds[0], true)).toEqual({
      ok: false,
      error: 'not-enrolled',
    })
    expect(await submitAttempt(payload, outsider, js.id, allCorrect)).toEqual({
      ok: false,
      error: 'not-enrolled',
    })
  })

  it('grades on the server and keeps the best score', async () => {
    expect(await submitAttempt(payload, s, js.id, allCorrect)).toEqual({
      ok: true,
      score: 100,
      correct: 3,
      total: 3,
    })
    expect(await submitAttempt(payload, s, js.id, oneWrong)).toEqual({
      ok: true,
      score: 67,
      correct: 2,
      total: 3,
    })
    expect(await bestOf(s.id, js.id)).toBe(100)
  })

  it('rejects tampered answers and leaves the best score alone', async () => {
    const swapped = allCorrect.map((a, i) => ({
      ...a,
      optionId: allCorrect[(i + 1) % allCorrect.length].optionId,
    }))
    expect(await submitAttempt(payload, s, js.id, swapped)).toEqual({ ok: false, error: 'unknown' })
    expect(await submitAttempt(payload, s, js.id, allCorrect.slice(1))).toEqual({
      ok: false,
      error: 'unknown',
    })
    expect(await bestOf(s.id, js.id)).toBe(100)
  })

  it('a course without a test cannot be submitted', async () => {
    await enroll(payload, s, ux.id)
    expect(await submitAttempt(payload, s, ux.id, allCorrect)).toEqual({
      ok: false,
      error: 'unknown',
    })
  })
})
