import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

import config from '@/payload.config'
import { relId } from '@/access'
import { getCatalog } from '@/lib/data/catalog'
import { getCourseDetail } from '@/lib/data/course'
import { getStudentCourses } from '@/lib/data/dashboard'
import { getLessonView } from '@/lib/data/learn-views'
import type { Enrollment, User } from '@/payload-types'

import { seededCourse } from '../helpers/student'

let payload: Payload
let maria: User
let andrii: User
let olena: User
let js: { id: number; lessonIds: number[] }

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

describe('course students and progress (seeded lms.db, read-only)', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })
    maria = await userByEmail('maria@lms.local')
    andrii = await userByEmail('andrii@lms.local')
    olena = await userByEmail('olena@lms.local')
    js = await seededCourse(payload, 'Основи JavaScript')
  })

  afterAll(() => {
    vi.restoreAllMocks()
  })

  it('the owner sees each student with the same progress the student sees', async () => {
    const { docs } = await payload.find({
      collection: 'enrollments',
      where: { course: { equals: js.id } },
      depth: 1,
      overrideAccess: false,
      user: olena,
    })
    const row = docs.find((e) => relId(e.user) === maria.id)!
    expect(row.progress).toBe(40)
    expect(row.progress).toBe(
      (await getCourseDetail(payload, maria, String(js.id)))!.learner!.progress,
    )
  })

  it('the same parity holds on a course without a test', async () => {
    const taras = await userByEmail('taras@lms.local')
    const ux = await seededCourse(payload, 'Вступ до UX-дизайну')
    const { docs } = await payload.find({
      collection: 'enrollments',
      where: { course: { equals: ux.id } },
      depth: 1,
      overrideAccess: false,
      user: andrii,
    })
    const row = docs.find((e) => relId(e.user) === taras.id)!
    expect(row.progress).toBeGreaterThan(0)
    expect(row.progress).toBe(
      (await getCourseDetail(payload, taras, String(ux.id)))!.learner!.progress,
    )
  })

  it('the course carries its students for the owner only', async () => {
    const forOwner = await payload.findByID({
      collection: 'courses',
      id: js.id,
      depth: 1,
      overrideAccess: false,
      user: olena,
    })
    // other int files enrol throwaway students in JS while they run, so look for maria instead of counting
    expect(forOwner.students?.docs?.map((e) => relId((e as Enrollment).user))).toContain(maria.id)
    for (const user of [maria, andrii, null]) {
      const c = await payload.findByID({
        collection: 'courses',
        id: js.id,
        overrideAccess: false,
        user,
      })
      expect(c.students).toBeUndefined()
    }
  })

  it("a student's own enrolment has no progress field", async () => {
    const { docs } = await payload.find({
      collection: 'enrollments',
      where: { user: { equals: maria.id } },
      overrideAccess: false,
      user: maria,
    })
    expect(docs[0].progress).toBeUndefined()
  })

  it('site loaders skip the students join', async () => {
    const findByID = vi.spyOn(payload, 'findByID')
    const find = vi.spyOn(payload, 'find')
    try {
      await getCourseDetail(payload, maria, String(js.id))
      await getCatalog(payload, maria, { q: '', page: 1 })
      await getStudentCourses(payload, maria)
      await getLessonView(payload, maria, String(js.id), String(js.lessonIds[0]))
      const calls = [...findByID.mock.calls, ...find.mock.calls].filter(
        ([a]) => a.collection === 'courses',
      )
      expect(calls.length).toBeGreaterThan(0)
      for (const [args] of calls) {
        // a nested population carries no `joins`, so it must select fields without `students`
        const skipsJoin =
          (args as { joins?: { students?: unknown } }).joins?.students === false ||
          (Boolean((args as { select?: object }).select) &&
            !('students' in (args as { select: object }).select))
        expect(skipsJoin, `courses read without joins/select: ${Object.keys(args).join()}`).toBe(
          true,
        )
      }
    } finally {
      findByID.mockRestore()
      find.mockRestore()
    }
  })
})
