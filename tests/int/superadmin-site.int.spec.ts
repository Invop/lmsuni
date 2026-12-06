import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import config from '@/payload.config'
import { getCatalog } from '@/lib/data/catalog'
import { getCourseDetail } from '@/lib/data/course'
import { getLessonView, getTestView } from '@/lib/data/learn-views'
import { enroll, setLessonDone, submitAttempt } from '@/lib/data/learn-writes'
import type { User } from '@/payload-types'

import { seededCourse } from '../helpers/student'
import { createSuperAdmin, removeSuperAdmin } from '../helpers/superadmin'
import { createCourseFor, createTeacher, removeTeacher } from '../helpers/teacher'

let payload: Payload
let SA: User
let T: User
let js: { id: number; lessonIds: number[] }
let python: { id: number }
let D: Awaited<ReturnType<typeof createCourseFor>>
const DRAFT_TITLE = 'Чернетка для суперадміна'

beforeAll(async () => {
  payload = await getPayload({ config })
  SA = (await createSuperAdmin(payload, 'site')).user
  T = (await createTeacher(payload, 'superadmin-site')).user
  D = await createCourseFor(payload, T.id, {
    title: DRAFT_TITLE,
    lessons: ['Перший', 'Другий'],
    test: true,
  })
  js = await seededCourse(payload, 'Основи JavaScript')
  python = await seededCourse(payload, 'Python для аналізу даних')
})

afterAll(async () => {
  await removeTeacher(payload, T.id)
  await removeSuperAdmin(payload, SA.id)
})

describe('the superadmin on the site', () => {
  it("sees another teacher's draft as its owner would, under the teacher's name", async () => {
    expect(await getCourseDetail(payload, SA, String(D.id))).toMatchObject({
      viewer: 'owner',
      asSuperAdmin: true,
      learner: null,
      teacherName: 'Тестовий Викладач',
    })
    expect(await getCourseDetail(payload, T, String(D.id))).toMatchObject({
      viewer: 'owner',
      asSuperAdmin: false,
    })
    expect(await getCourseDetail(payload, SA, String(python.id))).toMatchObject({
      viewer: 'owner',
      lessons: [],
    })
  })

  it('previews lessons and the test without answers or progress', async () => {
    expect(await getLessonView(payload, SA, String(D.id), String(D.lessonIds[1]))).toMatchObject({
      kind: 'open',
      view: { preview: true, progress: null, done: false },
    })
    const test = await getTestView(payload, SA, String(D.id))
    expect(test).toMatchObject({ kind: 'open', view: { preview: true, asSuperAdmin: true } })
    expect(JSON.stringify(test)).not.toContain('isCorrect')
    expect(await getTestView(payload, T, String(D.id))).toMatchObject({
      view: { asSuperAdmin: false },
    })
  })

  it('neither enrols, nor marks a lesson, nor takes a test', async () => {
    expect(await enroll(payload, SA, js.id)).toMatchObject({ ok: false })
    expect(await setLessonDone(payload, SA, js.lessonIds[0], true)).toMatchObject({ ok: false })
    expect(
      await submitAttempt(payload, SA, js.id, [{ questionId: 'x', optionId: 'y' }]),
    ).toMatchObject({ ok: false })
    expect(
      (
        await payload.count({
          collection: 'enrollments',
          where: { user: { equals: SA.id } },
          overrideAccess: true,
        })
      ).totalDocs,
    ).toBe(0)
  })

  it('the catalog shows them no drafts', async () => {
    for (const q of ['Python для аналізу даних', DRAFT_TITLE]) {
      expect((await getCatalog(payload, SA, { q, page: 1 })).cards).toEqual([])
    }
  })
})
