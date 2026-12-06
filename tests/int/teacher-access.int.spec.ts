import { Forbidden, getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import config from '@/payload.config'
import type { User } from '@/payload-types'

import { enrollAs, createStudent, removeStudent } from '../helpers/student'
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
