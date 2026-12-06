// @vitest-environment node
import { Forbidden, getPayload, ValidationError, type Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import config from '@/payload.config'
import { relId } from '@/access'
import type { Enrollment, User } from '@/payload-types'

import { createStudent, enrollAs, removeStudent } from '../helpers/student'
import { createSuperAdmin, removeSuperAdmin } from '../helpers/superadmin'
import { createCourseFor, createTeacher, paragraph, removeTeacher } from '../helpers/teacher'

let payload: Payload
let SA: User
let T: User
let T2: User
let S: User
let P: Awaited<ReturnType<typeof createCourseFor>>
let D: Awaited<ReturnType<typeof createCourseFor>>

const asUser = (user: User | null) => ({ overrideAccess: false as const, user })

beforeAll(async () => {
  payload = await getPayload({ config })
  SA = (await createSuperAdmin(payload, 'courses')).user
  T = (await createTeacher(payload, 'sa-courses')).user
  T2 = (await createTeacher(payload, 'sa-courses-2')).user
  S = (await createStudent(payload, 'sa-courses')).user
  P = await createCourseFor(payload, T.id, {
    title: 'Опублікований курс',
    lessons: ['Один'],
    publish: true,
    test: true,
  })
  D = await createCourseFor(payload, T2.id, { title: 'Чернетка', lessons: ['Один'], test: true })
  await enrollAs(payload, S.id, P.id)
})

afterAll(async () => {
  await removeStudent(payload, S.id)
  await removeTeacher(payload, T2.id)
  await removeTeacher(payload, T.id)
  await removeSuperAdmin(payload, SA.id)
})

describe('the superadmin manages any course', () => {
  it("reads another teacher's draft, its lesson content and its answers", async () => {
    expect(
      await payload.findByID({ collection: 'courses', id: D.id, ...asUser(SA) }),
    ).toMatchObject({ status: 'draft' })
    const lesson = await payload.findByID({
      collection: 'lessons',
      id: D.lessonIds[0],
      ...asUser(SA),
    })
    expect(lesson.content).toBeTruthy()
    const test = await payload.findByID({ collection: 'tests', id: D.testId!, ...asUser(SA) })
    expect(test.questions[0].options.map((o) => o.isCorrect)).toEqual([true, false])
  })

  it('edits and deletes any course, lesson and test, and adds them to any course', async () => {
    const updated = await payload.update({
      collection: 'courses',
      id: D.id,
      data: { title: 'Нова назва' },
      ...asUser(SA),
    })
    expect(updated.title).toBe('Нова назва')

    const lesson = await payload.create({
      collection: 'lessons',
      data: { course: D.id, title: 'Від суперадміна', type: 'text', content: paragraph('a') },
      ...asUser(SA),
    })
    expect(relId(lesson.course)).toBe(D.id)
    const renamed = await payload.update({
      collection: 'lessons',
      id: lesson.id,
      data: { title: 'Перейменований' },
      ...asUser(SA),
    })
    expect(renamed.title).toBe('Перейменований')
    await payload.delete({ collection: 'lessons', id: lesson.id, ...asUser(SA) })

    const test = await payload.update({
      collection: 'tests',
      id: D.testId!,
      data: { passingScore: 80 },
      ...asUser(SA),
    })
    expect(test.passingScore).toBe(80)
    await payload.delete({ collection: 'tests', id: D.testId!, ...asUser(SA) })
    const again = await payload.create({
      collection: 'tests',
      data: {
        course: D.id,
        passingScore: 50,
        questions: [
          {
            text: 'Питання?',
            options: [
              { text: 'Так', isCorrect: true },
              { text: 'Ні', isCorrect: false },
            ],
          },
        ],
      },
      ...asUser(SA),
    })
    expect(relId(again.course)).toBe(D.id)

    const spare = await createCourseFor(payload, T2.id, { title: 'Зайвий', lessons: [] })
    await payload.delete({ collection: 'courses', id: spare.id, ...asUser(SA) })
    expect(
      await payload.findByID({
        collection: 'courses',
        id: spare.id,
        overrideAccess: true,
        disableErrors: true,
      }),
    ).toBeNull()
  })

  it('creates a course for a teacher and passes it on, only ever to a teacher', async () => {
    const c = await payload.create({
      collection: 'courses',
      data: { title: 'Курс від суперадміна', status: 'draft', owner: T.id },
      ...asUser(SA),
    })
    expect(relId(c.owner)).toBe(T.id)
    for (const owner of [undefined, SA.id, S.id]) {
      await expect(
        payload.create({
          collection: 'courses',
          data: { title: 'Без викладача', status: 'draft', owner: owner as number },
          ...asUser(SA),
        }),
      ).rejects.toBeInstanceOf(ValidationError)
    }
    const passed = await payload.update({
      collection: 'courses',
      id: c.id,
      data: { owner: T2.id },
      ...asUser(SA),
    })
    expect(relId(passed.owner)).toBe(T2.id)
    await expect(
      payload.update({ collection: 'courses', id: c.id, data: { owner: S.id }, ...asUser(SA) }),
    ).rejects.toBeInstanceOf(ValidationError)
    // a teacher still cannot hand a course over: the value is dropped
    const kept = await payload.update({
      collection: 'courses',
      id: c.id,
      data: { owner: T.id },
      ...asUser(T2),
    })
    expect(relId(kept.owner)).toBe(T2.id)
  })

  it("sees any course's students and their progress", async () => {
    const course = await payload.findByID({
      collection: 'courses',
      id: P.id,
      depth: 1,
      ...asUser(SA),
    })
    expect(course.students?.docs?.map((e) => relId((e as Enrollment).user))).toContain(S.id)
    const { docs } = await payload.find({
      collection: 'enrollments',
      where: { course: { equals: P.id } },
      ...asUser(SA),
    })
    expect(docs[0].progress).toBe(0)
  })

  it('teachers keep their limits', async () => {
    expect(
      await payload.findByID({
        collection: 'courses',
        id: D.id,
        disableErrors: true,
        ...asUser(T),
      }),
    ).toBeNull()
    await expect(
      payload.update({ collection: 'courses', id: D.id, data: { title: 'Чужий' }, ...asUser(T) }),
    ).rejects.toBeInstanceOf(Forbidden)
    await expect(
      payload.create({
        collection: 'lessons',
        data: { course: D.id, title: 'Чужий', type: 'text', content: paragraph('a') },
        ...asUser(T),
      }),
    ).rejects.toBeInstanceOf(Forbidden)
  })
})
