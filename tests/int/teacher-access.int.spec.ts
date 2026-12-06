import { Forbidden, getPayload, type Payload, type Where } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import config from '@/payload.config'
import type { User } from '@/payload-types'

import { enrollAs, createStudent, removeStudent } from '../helpers/student'
import { createSuperAdmin, removeSuperAdmin } from '../helpers/superadmin'
import { createCourseFor, createTeacher, removeTeacher } from '../helpers/teacher'

let payload: Payload
let T: User
let S: User
let C: { id: number; lessonIds: number[]; testId: number | null }

const asUser = (user: User) => ({ overrideAccess: false as const, user })

beforeAll(async () => {
  payload = await getPayload({ config })
  T = (await createTeacher(payload, 'access')).user
  C = await createCourseFor(payload, T.id, {
    title: 'Курс для перевірки доступу',
    lessons: ['Урок 1'],
    publish: true,
    test: true,
  })
  S = (await createStudent(payload, 'teacher-access')).user
  await enrollAs(payload, S.id, C.id)
})

afterAll(async () => {
  await removeStudent(payload, S.id)
  await removeTeacher(payload, T.id)
})

describe('teachers do not study', () => {
  it('a teacher cannot enrol, not even on their own course', async () => {
    await expect(
      payload.create({
        collection: 'enrollments',
        data: { user: T.id, course: C.id },
        ...asUser(T),
      }),
    ).rejects.toThrow()
  })

  it('a teacher cannot submit an attempt; a student can', async () => {
    // Everything else is valid (enrolled, complete correct answers), so only access can reject.
    await enrollAs(payload, T.id, C.id)
    const test = await payload.findByID({
      collection: 'tests',
      id: C.testId!,
      depth: 0,
      overrideAccess: true,
    })
    const answers = test.questions.map((q) => ({
      questionId: q.id!,
      optionId: q.options.find((o) => o.isCorrect)!.id!,
    }))

    await expect(
      payload.create({
        collection: 'test-attempts',
        data: { user: T.id, test: C.testId!, answers },
        ...asUser(T),
      }),
    ).rejects.toBeInstanceOf(Forbidden)

    const attempt = await payload.create({
      collection: 'test-attempts',
      data: { user: S.id, test: C.testId!, answers },
      ...asUser(S),
    })
    expect(attempt.passed).toBe(true)
  })

  it("a teacher cannot enrol or submit on another teacher's published course either", async () => {
    const other = (await createTeacher(payload, 'access-other')).user
    try {
      const O = await createCourseFor(payload, other.id, {
        title: 'Чужий курс для перевірки доступу',
        lessons: ['Урок 1'],
        publish: true,
        test: true,
      })
      await expect(
        payload.create({
          collection: 'enrollments',
          data: { user: T.id, course: O.id },
          ...asUser(T),
        }),
      ).rejects.toBeInstanceOf(Forbidden)

      // enrolled and fully correct, so only access can reject the attempt
      await enrollAs(payload, T.id, O.id)
      const test = await payload.findByID({
        collection: 'tests',
        id: O.testId!,
        depth: 0,
        overrideAccess: true,
      })
      const answers = test.questions.map((q) => ({
        questionId: q.id!,
        optionId: q.options.find((o) => o.isCorrect)!.id!,
      }))
      await expect(
        payload.create({
          collection: 'test-attempts',
          data: { user: T.id, test: O.testId!, answers },
          ...asUser(T),
        }),
      ).rejects.toBeInstanceOf(Forbidden)
    } finally {
      await removeTeacher(payload, other.id)
    }
  })

  it("nobody deletes an enrolment through access, and the student's progress survives", async () => {
    const { docs } = await payload.find({
      collection: 'enrollments',
      where: { user: { equals: S.id } },
      overrideAccess: true,
    })
    await expect(
      payload.delete({ collection: 'enrollments', id: docs[0].id, ...asUser(T) }),
    ).rejects.toThrow()
    await expect(
      payload.delete({ collection: 'enrollments', id: docs[0].id, ...asUser(S) }),
    ).rejects.toThrow()
    expect(
      (
        await payload.count({
          collection: 'enrollments',
          where: { user: { equals: S.id } },
          overrideAccess: true,
        })
      ).totalDocs,
    ).toBe(1)
  })
})

describe("another teacher's answers and lesson content stay closed to queries", () => {
  let other: User

  beforeAll(async () => {
    other = (await createTeacher(payload, 'access-query')).user
  })

  afterAll(async () => {
    await removeTeacher(payload, other.id)
  })

  it('cannot filter tests by the correct-answer box', async () => {
    await expect(
      payload.find({
        collection: 'tests',
        where: { 'questions.options.isCorrect': { equals: true } },
        ...asUser(other),
      }),
    ).rejects.toThrow()
  })

  it('cannot filter lessons by their content or video', async () => {
    for (const where of <Where[]>[
      { content: { exists: true } },
      { videoUrl: { like: 'youtube' } },
      { videoDescription: { exists: true } },
    ]) {
      await expect(
        payload.find({ collection: 'lessons', where, ...asUser(other) }),
      ).rejects.toThrow()
    }
  })

  it('cannot sort lessons by their content', async () => {
    await expect(
      payload.find({ collection: 'lessons', sort: '-content', ...asUser(other) }),
    ).rejects.toThrow()
  })

  it('cannot reach them through a relationship or a join', async () => {
    const lessonContent: Where = { 'course.lessons.content': { exists: true } }
    await expect(
      payload.find({ collection: 'lessons', where: lessonContent, ...asUser(other) }),
    ).rejects.toThrow()
    await expect(
      payload.find({
        collection: 'courses',
        where: { 'test.questions.options.isCorrect': { equals: true } },
        ...asUser(other),
      }),
    ).rejects.toThrow()
    await expect(
      payload.findByID({
        collection: 'courses',
        id: C.id,
        joins: { lessons: { where: { content: { exists: true } } } },
        ...asUser(other),
      }),
    ).rejects.toThrow()
    await expect(
      payload.findByID({
        collection: 'courses',
        id: C.id,
        joins: { test: { sort: 'questions.options.isCorrect' } },
        ...asUser(other),
      }),
    ).rejects.toThrow()
  })

  it('the superadmin still filters by them', async () => {
    const sa = await createSuperAdmin(payload, 'access-query')
    try {
      const tests = await payload.find({
        collection: 'tests',
        where: {
          course: { equals: C.id },
          'questions.options.isCorrect': { equals: true },
        },
        ...asUser(sa.user),
      })
      expect(tests.totalDocs).toBe(1)
      const lessons = await payload.find({
        collection: 'lessons',
        where: { course: { equals: C.id }, content: { exists: true } },
        ...asUser(sa.user),
      })
      expect(lessons.totalDocs).toBe(1)
    } finally {
      await removeSuperAdmin(payload, sa.user.id)
    }
  })

  it('the owner still reads the correct answers of their own test', async () => {
    const res = await payload.find({
      collection: 'tests',
      where: { course: { equals: C.id } },
      ...asUser(T),
    })
    expect(res.docs[0]?.questions[0]?.options.some((o) => o.isCorrect)).toBe(true)
  })
})
