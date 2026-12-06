// @vitest-environment node
// jose (the login token) rejects the jsdom realm's Uint8Array, so this file runs under node.
import { Forbidden, getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { relId } from '@/access'
import config from '@/payload.config'
import type { User } from '@/payload-types'

import { createStudent, enrollAs, removeStudent } from '../helpers/student'
import { createSuperAdmin, removeSuperAdmin } from '../helpers/superadmin'
import { createCourseFor, createTeacher, removeTeacher } from '../helpers/teacher'

type Made = { id: number; lessonIds: number[]; testId: number | null }

let payload: Payload
let SA: User
let T: User
let C1: Made
let C2: Made
const students: User[] = []

const asUser = (user: User | null) => ({ overrideAccess: false as const, user })

const newStudent = async (tag: string, ...courses: Made[]) => {
  const { user } = await createStudent(payload, tag)
  students.push(user)
  for (const course of courses) await enrollAs(payload, user.id, course.id)
  return user
}

const submit = async (user: User, course: Made, correct: boolean) => {
  const test = await payload.findByID({
    collection: 'tests',
    id: course.testId!,
    depth: 0,
    overrideAccess: true,
  })
  const answers = (test.questions ?? []).map((q) => ({
    questionId: q.id!,
    optionId: q.options!.find((o) => Boolean(o.isCorrect) === correct)!.id!,
  }))
  return payload.create({
    collection: 'test-attempts',
    data: { user: user.id, test: course.testId!, answers },
    ...asUser(user),
  })
}

/** `right` of two questions answered correctly, the rest wrongly: 100, 50 or 0 %. */
const submitTwoQuestions = async (user: User, course: Made, right: number) => {
  const test = await payload.findByID({
    collection: 'tests',
    id: course.testId!,
    depth: 0,
    overrideAccess: true,
  })
  const answers = (test.questions ?? []).map((q, index) => ({
    questionId: q.id!,
    optionId: q.options!.find((o) => Boolean(o.isCorrect) === index < right)!.id!,
  }))
  return payload.create({
    collection: 'test-attempts',
    data: { user: user.id, test: course.testId!, answers },
    ...asUser(user),
  })
}

/** A published course whose test has two questions. */
const twoQuestionCourse = async (title: string): Promise<Made> => {
  const course = await createCourseFor(payload, T.id, {
    title,
    lessons: ['Урок 1'],
    publish: true,
  })
  const question = (text: string) => ({
    text,
    options: [
      { text: 'Так', isCorrect: true },
      { text: 'Ні', isCorrect: false },
    ],
  })
  const test = await payload.create({
    collection: 'tests',
    data: {
      course: course.id,
      passingScore: 60,
      questions: [question('Перше?'), question('Друге?')],
    },
    overrideAccess: true,
  })
  return { ...course, testId: test.id }
}

const enrolmentOf = async (user: User, course: Made) =>
  (
    await payload.find({
      collection: 'enrollments',
      where: { and: [{ user: { equals: user.id } }, { course: { equals: course.id } }] },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
  ).docs[0]

const attemptsIn = async (user: User, course: Made) =>
  (
    await payload.count({
      collection: 'test-attempts',
      where: { and: [{ user: { equals: user.id } }, { course: { equals: course.id } }] },
      overrideAccess: true,
    })
  ).totalDocs

beforeAll(async () => {
  payload = await getPayload({ config })
  SA = (await createSuperAdmin(payload, 'results')).user
  T = (await createTeacher(payload, 'results')).user
  const spec = { lessons: ['Урок 1', 'Урок 2'], publish: true, test: true }
  C1 = await createCourseFor(payload, T.id, { title: 'Результати 1', ...spec })
  C2 = await createCourseFor(payload, T.id, { title: 'Результати 2', ...spec })
})

afterAll(async () => {
  for (const s of students) await removeStudent(payload, s.id)
  if (T) await removeTeacher(payload, T.id)
  if (SA) await removeSuperAdmin(payload, SA.id)
})

describe('the superadmin and results', () => {
  it("edits a student's completed lessons but not the best score", async () => {
    const s = await newStudent('edit', C1)
    await submit(s, C1, false)
    const e = await enrolmentOf(s, C1)
    const updated = await payload.update({
      collection: 'enrollments',
      id: e.id,
      data: { completedLessons: [C1.lessonIds[0]], bestTestScore: 100 },
      ...asUser(SA),
    })
    expect(updated.completedLessons?.map((l) => relId(l))).toEqual([C1.lessonIds[0]])
    expect(updated.bestTestScore).toBe(0)
  })

  it('creates no enrolment and no attempt', async () => {
    const s = await newStudent('nocreate')
    await expect(
      payload.create({
        collection: 'enrollments',
        data: { user: s.id, course: C1.id },
        ...asUser(SA),
      }),
    ).rejects.toBeInstanceOf(Forbidden)
    await expect(
      payload.create({
        collection: 'test-attempts',
        data: { user: s.id, test: C1.testId!, answers: [] },
        ...asUser(SA),
      }),
    ).rejects.toBeInstanceOf(Forbidden)
  })

  it('deleting attempts recomputes the best score', async () => {
    const s = await newStudent('recompute', C1)
    const good = await submit(s, C1, true)
    const bad = await submit(s, C1, false)
    expect((await enrolmentOf(s, C1)).bestTestScore).toBe(100)
    await payload.delete({ collection: 'test-attempts', id: bad.id, ...asUser(SA) })
    expect((await enrolmentOf(s, C1)).bestTestScore).toBe(100)
    const bad2 = await submit(s, C1, false)
    await payload.delete({ collection: 'test-attempts', id: good.id, ...asUser(SA) })
    expect((await enrolmentOf(s, C1)).bestTestScore).toBe(0)
    await payload.delete({ collection: 'test-attempts', id: bad2.id, ...asUser(SA) })
    expect((await enrolmentOf(s, C1)).bestTestScore ?? null).toBeNull()
  })

  it('a bulk delete of several attempts leaves the best of the rest', async () => {
    const course = await twoQuestionCourse('Результати 3')
    const s = await newStudent('bulk-attempts', course)
    const full = await submitTwoQuestions(s, course, 2)
    const half = await submitTwoQuestions(s, course, 1)
    await submitTwoQuestions(s, course, 0)
    expect((await enrolmentOf(s, course)).bestTestScore).toBe(100)
    await payload.delete({
      collection: 'test-attempts',
      where: { id: { in: [full.id, half.id] } },
      ...asUser(SA),
    })
    expect((await enrolmentOf(s, course)).bestTestScore).toBe(0)
    expect(await attemptsIn(s, course)).toBe(1)
  })

  it("deleting the course's test clears the best score", async () => {
    const course = await twoQuestionCourse('Результати 4')
    const s = await newStudent('test-delete', course)
    await submitTwoQuestions(s, course, 2)
    await submitTwoQuestions(s, course, 1)
    expect((await enrolmentOf(s, course)).bestTestScore).toBe(100)
    await payload.delete({ collection: 'tests', id: course.testId!, ...asUser(T) })
    expect(await attemptsIn(s, course)).toBe(0)
    expect((await enrolmentOf(s, course)).bestTestScore ?? null).toBeNull()
  })

  it("deleting an enrolment removes that course's attempts only", async () => {
    const s = await newStudent('enrol-delete', C1, C2)
    await submit(s, C1, true)
    await submit(s, C2, true)
    const e = await enrolmentOf(s, C1)
    await payload.delete({ collection: 'enrollments', id: e.id, ...asUser(SA) })
    expect(await enrolmentOf(s, C1)).toBeUndefined()
    expect(await attemptsIn(s, C1)).toBe(0)
    expect(await attemptsIn(s, C2)).toBe(1)
    expect((await enrolmentOf(s, C2)).bestTestScore).toBe(100)
  })

  it('a bulk delete removes the attempts of every enrolment', async () => {
    const a = await newStudent('bulk-a', C2)
    const b = await newStudent('bulk-b', C2)
    await submit(a, C2, true)
    await submit(b, C2, true)
    await payload.delete({
      collection: 'enrollments',
      where: { course: { equals: C2.id } },
      ...asUser(SA),
    })
    expect(
      (
        await payload.count({
          collection: 'test-attempts',
          where: { course: { equals: C2.id } },
          overrideAccess: true,
        })
      ).totalDocs,
    ).toBe(0)
  })

  it('teachers and students still delete neither', async () => {
    const s = await newStudent('nodelete', C1)
    const attempt = await submit(s, C1, true)
    const e = await enrolmentOf(s, C1)
    for (const user of [T, s]) {
      await expect(
        payload.delete({ collection: 'enrollments', id: e.id, ...asUser(user) }),
      ).rejects.toBeInstanceOf(Forbidden)
      await expect(
        payload.delete({ collection: 'test-attempts', id: attempt.id, ...asUser(user) }),
      ).rejects.toBeInstanceOf(Forbidden)
    }
  })
})
