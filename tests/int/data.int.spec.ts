import { getPayload, type Payload } from 'payload'
import { beforeAll, describe, expect, it } from 'vitest'

import config from '@/payload.config'
import { getCatalog } from '@/lib/data/catalog'
import { getCourseDetail } from '@/lib/data/course'
import { getStudentCourses } from '@/lib/data/dashboard'
import type { User } from '@/payload-types'

let payload: Payload
let olena: User
let andrii: User
let maria: User
let taras: User
let jsId: number
let pythonDraftId: number

const userByEmail = async (email: string) => {
  const { docs } = await payload.find({
    collection: 'users',
    where: { email: { equals: email } },
    limit: 1,
    overrideAccess: true,
  })
  if (!docs[0]) throw new Error(`Seed user ${email} is missing (run pnpm seed on an empty DB)`)
  return docs[0]
}

const courseIdByTitle = async (title: string) => {
  const { docs } = await payload.find({
    collection: 'courses',
    where: { title: { equals: title } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  if (!docs[0]) throw new Error(`Seed course «${title}» is missing`)
  return docs[0].id
}

describe('data layer (seeded lms.db)', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })
    olena = await userByEmail('olena@lms.local')
    andrii = await userByEmail('andrii@lms.local')
    maria = await userByEmail('maria@lms.local')
    taras = await userByEmail('taras@lms.local')
    jsId = await courseIdByTitle('Основи JavaScript')
    pythonDraftId = await courseIdByTitle('Python для аналізу даних')
  })

  it('guest catalog shows published courses only', async () => {
    const r = await getCatalog(payload, null, { q: '', page: 1 })
    const titles = r.cards.map((c) => c.title)
    expect(titles).toEqual(expect.arrayContaining(['Основи JavaScript', 'Вступ до UX-дизайну']))
    expect(titles).not.toContain('Python для аналізу даних')
    expect(r.catalogEmpty).toBe(false)
    expect(r.cards.find((c) => c.title === 'Основи JavaScript')).toMatchObject({
      lessonCount: 4,
      hasTest: true,
      teacherName: 'Олена Коваленко',
      progress: null,
    })
  })

  it('lower-case Cyrillic query matches', async () => {
    const r = await getCatalog(payload, null, { q: 'основи', page: 1 })
    expect(r.cards.map((c) => c.title)).toEqual([
      'Основи JavaScript',
      'Основи Python для початківців',
    ])
    expect(r.query).toBe('основи')
  })

  it('the seed fills two catalog pages; a page beyond the end is clamped to the last', async () => {
    const first = await getCatalog(payload, null, { q: '', page: 1 })
    expect(first.cards).toHaveLength(12)
    expect(first.totalPages).toBe(2)
    const last = await getCatalog(payload, null, { q: '', page: 99 })
    expect(last.page).toBe(2)
    expect(last.cards.map((c) => c.title)).toEqual(['Публічні виступи та презентації'])
  })

  it('maria sees her progress; the teacher does not see her own draft', async () => {
    const js = (await getCatalog(payload, maria, { q: '', page: 1 })).cards.find(
      (c) => c.title === 'Основи JavaScript',
    )
    expect(js?.progress).toBe(40)
    expect(
      (await getCatalog(payload, olena, { q: '', page: 1 })).cards.map((c) => c.title),
    ).not.toContain('Python для аналізу даних')
  })

  it("the course owner does not see a student's progress as her own", async () => {
    const js = (await getCatalog(payload, olena, { q: '', page: 1 })).cards.find(
      (c) => c.title === 'Основи JavaScript',
    )
    expect(js?.progress).toBeNull()
  })

  it('course detail: viewers, 404 cases, test summary', async () => {
    expect(await getCourseDetail(payload, null, 'abc')).toBeNull()
    expect(await getCourseDetail(payload, null, '999999')).toBeNull()
    expect(await getCourseDetail(payload, null, String(pythonDraftId))).toBeNull()
    expect((await getCourseDetail(payload, olena, String(pythonDraftId)))?.viewer).toBe('owner')
    expect(await getCourseDetail(payload, null, String(jsId))).toMatchObject({
      viewer: 'guest',
      test: { questionCount: 3, passingScore: 70 },
    })
    expect((await getCourseDetail(payload, null, String(jsId)))?.lessons).toHaveLength(4)
    expect((await getCourseDetail(payload, maria, String(jsId)))?.viewer).toBe('enrolled')
    expect((await getCourseDetail(payload, taras, String(jsId)))?.viewer).toBe('student')
  })

  it('signed-in viewers never get a draft; another teacher is a teacher, not a student (R10)', async () => {
    expect(await getCourseDetail(payload, andrii, String(pythonDraftId))).toBeNull()
    expect(await getCourseDetail(payload, maria, String(pythonDraftId))).toBeNull()
    expect((await getCourseDetail(payload, andrii, String(jsId)))?.viewer).toBe('teacher')
  })

  it("a course owner's dashboard does not list her students' enrollments", async () => {
    expect(await getStudentCourses(payload, olena)).toEqual([])
  })

  it('student dashboards', async () => {
    expect(await getStudentCourses(payload, maria)).toEqual([
      expect.objectContaining({
        title: 'Основи JavaScript',
        progress: 40,
        completedCount: 2,
        lessonCount: 4,
        test: { status: 'failed', bestScore: 67 },
      }),
    ])
    expect(await getStudentCourses(payload, taras)).toEqual([
      expect.objectContaining({ title: 'Вступ до UX-дизайну', progress: 33, test: null }),
    ])
  })
})
