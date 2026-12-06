// @vitest-environment node
// jose (the login token) rejects the jsdom realm's Uint8Array, so this file runs under node.
import { Forbidden, getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import config from '@/payload.config'
import { getCatalog } from '@/lib/data/catalog'
import { setLessonDone, submitAttempt } from '@/lib/data/learn-writes'
import type { QuizAnswer } from '@/lib/validation/quiz-take'
import type { User } from '@/payload-types'

import { createStudent, enrollAs, removeStudent } from '../helpers/student'
import { createSuperAdmin, removeSuperAdmin } from '../helpers/superadmin'
import { createCourseFor, createTeacher, removeTeacher } from '../helpers/teacher'

const TITLE = 'Курс для перевірки видалення'
const OWNS_COURSES = 'Спершу передайте курси цього викладача іншому викладачу'

let payload: Payload
let SA: User
let SA2: User
let T: User
let C: { id: number; lessonIds: number[]; testId: number | null }
let correct: QuizAnswer[]
const students: User[] = []

const asUser = (user: User | null) => ({ overrideAccess: false as const, user })
const roleError = (message: string) => ({ data: { errors: [{ path: 'role', message }] } })
const fresh = (id: number) => payload.findByID({ collection: 'users', id, overrideAccess: true })
const counts = async (userId: number) => ({
  enrollments: (
    await payload.count({
      collection: 'enrollments',
      where: { user: { equals: userId } },
      overrideAccess: true,
    })
  ).totalDocs,
  attempts: (
    await payload.count({
      collection: 'test-attempts',
      where: { user: { equals: userId } },
      overrideAccess: true,
    })
  ).totalDocs,
})
const makeStudent = async (tag: string) => {
  const made = await createStudent(payload, tag)
  students.push(made.user)
  return made
}
/** A student enrolled in C with lesson 0 done and one 100 % attempt. */
const studiedStudent = async (tag: string) => {
  const made = await makeStudent(tag)
  await enrollAs(payload, made.user.id, C.id, [C.lessonIds[0]])
  expect(await submitAttempt(payload, made.user, C.id, correct)).toMatchObject({ ok: true })
  return made
}

beforeAll(async () => {
  payload = await getPayload({ config })
  SA = (await createSuperAdmin(payload, 'deletion')).user
  SA2 = (await createSuperAdmin(payload, 'deletion-2')).user
  T = (await createTeacher(payload, 'deletion')).user
  C = await createCourseFor(payload, T.id, {
    title: TITLE,
    lessons: ['Перший урок', 'Другий урок'],
    publish: true,
    test: true,
  })
  const test = await payload.findByID({
    collection: 'tests',
    id: C.testId!,
    depth: 0,
    overrideAccess: true,
  })
  correct = (test.questions ?? []).map((q) => ({
    questionId: q.id!,
    optionId: q.options!.find((o) => o.isCorrect)!.id!,
  }))
})

afterAll(async () => {
  for (const s of students) {
    await removeStudent(payload, s.id).catch(() => undefined) // may be deleted by the test
  }
  await removeTeacher(payload, T.id)
  await removeSuperAdmin(payload, SA2.id)
  await removeSuperAdmin(payload, SA.id)
})

describe('deleting accounts', () => {
  it('deleting a student removes their enrolments and attempts and ends their session', async () => {
    const { user: s, email, password } = await studiedStudent('del-student')
    const { token } = await payload.login({ collection: 'users', data: { email, password } })
    expect(await counts(s.id)).toEqual({ enrollments: 1, attempts: 1 })

    await payload.delete({ collection: 'users', id: s.id, ...asUser(SA) })

    expect(await counts(s.id)).toEqual({ enrollments: 0, attempts: 0 })
    expect(
      (await payload.auth({ headers: new Headers({ Authorization: `JWT ${token}` }) })).user,
    ).toBeNull()
  })

  it('a teacher with a course is neither deleted nor made a student until the course moves', async () => {
    const t2 = (await createTeacher(payload, 'del-owner')).user
    const own = await createCourseFor(payload, t2.id, {
      title: 'Курс для передачі',
      lessons: ['Урок'],
    })
    await expect(payload.delete({ collection: 'users', id: t2.id, ...asUser(SA) })).rejects.toThrow(
      OWNS_COURSES,
    )
    // the guard is a hook: it holds without access checks too
    await expect(
      payload.delete({ collection: 'users', id: t2.id, overrideAccess: true }),
    ).rejects.toThrow(OWNS_COURSES)
    await expect(
      payload.update({ collection: 'users', id: t2.id, data: { role: 'user' }, ...asUser(SA) }),
    ).rejects.toMatchObject(roleError(OWNS_COURSES))
    await expect(
      payload.update({
        collection: 'users',
        id: t2.id,
        data: { role: 'user' },
        overrideAccess: true,
      }),
    ).rejects.toMatchObject(roleError(OWNS_COURSES))
    expect((await fresh(t2.id)).role).toBe('admin')

    await payload.update({
      collection: 'courses',
      id: own.id,
      data: { owner: T.id },
      ...asUser(SA),
    })
    expect(
      (
        await payload.update({
          collection: 'users',
          id: t2.id,
          data: { role: 'user' },
          ...asUser(SA),
        })
      ).role,
    ).toBe('user')
    await payload.delete({ collection: 'users', id: t2.id, ...asUser(SA) })
  })

  it('only the superadmin deletes accounts, never a superadmin', async () => {
    const { user: s } = await makeStudent('del-forbidden')
    await expect(
      payload.delete({ collection: 'users', id: SA2.id, ...asUser(SA) }),
    ).rejects.toBeInstanceOf(Forbidden)
    await expect(
      payload.delete({ collection: 'users', id: SA.id, ...asUser(SA) }),
    ).rejects.toBeInstanceOf(Forbidden)
    await expect(
      payload.delete({ collection: 'users', id: s.id, ...asUser(T) }),
    ).rejects.toBeInstanceOf(Forbidden)
    await expect(
      payload.delete({ collection: 'users', id: s.id, ...asUser(s) }),
    ).rejects.toBeInstanceOf(Forbidden)
    expect((await fresh(s.id)).id).toBe(s.id)
    expect((await fresh(SA2.id)).role).toBe('superadmin')
  })
})

describe('a student made a teacher', () => {
  it('keeps a frozen record, and studies again once a student', async () => {
    const { user: s } = await studiedStudent('frozen')
    await payload.update({ collection: 'users', id: s.id, data: { role: 'admin' }, ...asUser(SA) })
    const teacher = await fresh(s.id)

    expect(await setLessonDone(payload, teacher, C.lessonIds[1], true)).toMatchObject({
      ok: false,
    })
    const { cards } = await getCatalog(payload, teacher, { q: TITLE, page: 1 })
    expect(cards.find((c) => c.id === C.id)?.progress).toBeNull()

    const { docs } = await payload.find({
      collection: 'enrollments',
      where: { user: { equals: s.id } },
      depth: 0,
      overrideAccess: true,
    })
    expect(docs[0]).toMatchObject({
      completedLessons: [C.lessonIds[0]],
      bestTestScore: 100,
    })
    expect(await counts(s.id)).toEqual({ enrollments: 1, attempts: 1 })

    await payload.update({ collection: 'users', id: s.id, data: { role: 'user' }, ...asUser(SA) })
    expect(await setLessonDone(payload, await fresh(s.id), C.lessonIds[1], true)).toMatchObject({
      ok: true,
    })
  })

  it("deleting a former student's teacher account removes the old enrolment and attempts", async () => {
    const { user: s } = await studiedStudent('former')
    await payload.update({ collection: 'users', id: s.id, data: { role: 'admin' }, ...asUser(SA) })
    expect(await counts(s.id)).toEqual({ enrollments: 1, attempts: 1 })

    await payload.delete({ collection: 'users', id: s.id, ...asUser(SA) })

    expect(await counts(s.id)).toEqual({ enrollments: 0, attempts: 0 })
  })
})
