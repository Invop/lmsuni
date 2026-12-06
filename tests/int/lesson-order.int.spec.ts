import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import config from '@/payload.config'
import { LESSON_ORDER_FIELD } from '@/collections/Lessons'
import { getCatalog } from '@/lib/data/catalog'
import { getCourseDetail } from '@/lib/data/course'
import { getStudentCourses } from '@/lib/data/dashboard'
import { getLessonView } from '@/lib/data/learn-views'
import type { User } from '@/payload-types'

import { createStudent, enrollAs, removeStudent } from '../helpers/student'
import { createCourseFor, createTeacher, paragraph, removeTeacher } from '../helpers/teacher'

let payload: Payload
let T: User
let S: User
let C: { id: number; lessonIds: number[]; testId: number | null }

const titles = async () =>
  (await getCourseDetail(payload, S, String(C.id)))!.lessons.map((l) => l.title)

const key = (id: number) =>
  payload
    .findByID({ collection: 'lessons', id, depth: 0, overrideAccess: true })
    .then((l) => l[LESSON_ORDER_FIELD] as string)

beforeAll(async () => {
  payload = await getPayload({ config })
  T = (await createTeacher(payload, 'order')).user
  C = await createCourseFor(payload, T.id, {
    title: 'Курс для перевірки порядку уроків',
    lessons: ['А', 'Б', 'В'],
    publish: true,
    test: true,
  })
  S = (await createStudent(payload, 'lesson-order')).user
  await enrollAs(payload, S.id, C.id, [C.lessonIds[0]])
})

afterAll(async () => {
  await removeStudent(payload, S.id)
  await removeTeacher(payload, T.id)
})

describe('lesson order follows the orderable join', () => {
  it('keeps creation order and appends new lessons', async () => {
    expect(await titles()).toEqual(['А', 'Б', 'В'])
    await payload.create({
      collection: 'lessons',
      data: { course: C.id, title: 'Г', type: 'text', content: paragraph('Г') },
      overrideAccess: true,
    })
    expect(await titles()).toEqual(['А', 'Б', 'В', 'Г'])
  })

  it('a moved lesson moves everywhere on the site', async () => {
    const [a, b, c] = C.lessonIds
    // what a drag between А and Б does: a key strictly between their keys (fractional indexing: `${keyA}V`)
    await payload.update({
      collection: 'lessons',
      id: c,
      data: { [LESSON_ORDER_FIELD]: `${await key(a)}V` },
      overrideAccess: true,
    })
    expect((await titles()).slice(0, 3)).toEqual(['А', 'В', 'Б'])
    const lessonView = await getLessonView(payload, S, String(C.id), String(c))
    expect(lessonView).toMatchObject({
      kind: 'open',
      view: {
        prevHref: `/courses/${C.id}/lessons/${a}`,
        nextHref: `/courses/${C.id}/lessons/${b}`,
      },
    })
    // the sidebar is mapped separately from prev/next, so it needs its own check (Г was appended above)
    expect(lessonView.kind === 'open' ? lessonView.view.lessons.map((l) => l.title) : null).toEqual(
      ['А', 'В', 'Б', 'Г'],
    )
    expect((await getCourseDetail(payload, S, String(C.id)))!.learner!.continueHref).toBe(
      `/courses/${C.id}/lessons/${c}`,
    )
  })

  it('a lessons read without a sort follows the drag order', async () => {
    // after the move above; read like the admin's lessons list: the teacher's access, no sort
    const { docs } = await payload.find({
      collection: 'lessons',
      where: { course: { equals: C.id } },
      depth: 0,
      overrideAccess: false,
      user: T,
    })
    expect(docs.map((l) => l.title)).toEqual(['А', 'В', 'Б', 'Г'])
  })
})

describe('a teacher adds a lesson in the admin', () => {
  it('to their own draft course, at the end', async () => {
    const draft = await createCourseFor(payload, T.id, {
      title: 'Чернетка для нового уроку',
      lessons: ['Перший'],
    })
    const created = await payload.create({
      collection: 'lessons',
      data: { course: draft.id, title: 'Другий', type: 'text', content: paragraph('Другий') },
      overrideAccess: false,
      user: T,
    })
    const [last, added] = [await key(draft.lessonIds[0]), await key(created.id)]
    expect(added > last, `new key ${added} sorts after ${last}`).toBe(true)
  })
})

describe('the site reads every lesson of a course', () => {
  // 101 sequential lesson creates, so allow more than the default 5 s
  it('past the admin page size of 100', async () => {
    const big = await createCourseFor(payload, T.id, {
      title: 'Курс на 101 урок',
      lessons: Array.from({ length: 101 }, (_, i) => `Урок ${i + 1}`),
      publish: true,
    })
    await enrollAs(payload, S.id, big.id)

    const detail = await getCourseDetail(payload, T, String(big.id))
    const catalog = await getCatalog(payload, null, { q: 'Курс на 101 урок', page: 1 })
    const dashboard = await getStudentCourses(payload, S)
    expect({
      course: detail!.lessons.length,
      last: detail!.lessons[100]?.title,
      catalog: catalog.cards[0]?.lessonCount,
      dashboard: dashboard.find((card) => card.courseId === big.id)?.lessonCount,
    }).toEqual({ course: 101, last: 'Урок 101', catalog: 101, dashboard: 101 })
  }, 60_000)
})
