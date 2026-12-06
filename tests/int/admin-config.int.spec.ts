import { initI18n } from '@payloadcms/translations'
import { getPayload, type FilterOptionsProps, type Payload, type PayloadRequest } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import config from '@/payload.config'
import { enroll, submitAttempt } from '@/lib/data/learn-writes'
import type { User } from '@/payload-types'

import { createStudent, removeStudent } from '../helpers/student'
import { createSuperAdmin, removeSuperAdmin } from '../helpers/superadmin'
import { createCourseFor, createTeacher, removeTeacher } from '../helpers/teacher'

let payload: Payload
let olena: User
let maria: User
let T: User
let S: User
let SA: User

const fakeReq = (user: User | null) => ({ user, payload }) as unknown as PayloadRequest
const listArgs = (user: User | null) => ({ req: fakeReq(user), limit: 10, page: 1, sort: '' })

const userByEmail = async (email: string) => {
  const { docs } = await payload.find({
    collection: 'users',
    where: { email: { equals: email } },
    limit: 1,
    overrideAccess: true,
  })
  if (!docs[0]) throw new Error(`Seed user ${email} is missing`)
  return docs[0]
}

const filterOf = (slug: 'lessons' | 'tests' | 'enrollments' | 'test-attempts', name: string) => {
  const field = payload.collections[slug].config.fields.find(
    (f) => 'name' in f && f.name === name,
  ) as { filterOptions: (p: FilterOptionsProps) => unknown }
  return field.filterOptions
}

beforeAll(async () => {
  payload = await getPayload({ config: await config })
  olena = await userByEmail('olena@lms.local')
  maria = await userByEmail('maria@lms.local')
  T = (await createTeacher(payload, 'admin-config')).user
  S = (await createStudent(payload, 'admin-config')).user
  SA = (await createSuperAdmin(payload, 'admin-config')).user
})

afterAll(async () => {
  await removeSuperAdmin(payload, SA.id)
  await removeStudent(payload, S.id)
  await removeTeacher(payload, T.id)
})

describe('admin configuration', () => {
  it('the admin speaks Ukrainian', () => {
    expect(payload.config.i18n.fallbackLanguage).toBe('uk')
    expect(Object.keys(payload.config.i18n.supportedLanguages)).toEqual(['uk'])
  })

  it('every visible field, array row and collection label is Ukrainian', async () => {
    const i18n = await initI18n({ config: payload.config.i18n, context: 'api', language: 'uk' })
    const text = (label: unknown): string =>
      typeof label === 'function'
        ? String(label({ i18n, t: i18n.t }))
        : typeof label === 'object' && label !== null
          ? String((label as Record<string, unknown>).uk)
          : String(label)
    const english: string[] = []
    const check = (where: string, label: unknown) => {
      if (label === false) return
      const value = text(label)
      // «Email» is the design's word for the field (site forms say it too) and Payload's own uk text
      if (value === 'Email') return
      if (!/[А-Яа-яІіЇїЄєҐґ]/.test(value)) english.push(`${where}: ${value}`)
    }
    type F = {
      type: string
      name?: string
      label?: unknown
      labels?: { singular?: unknown }
      hidden?: boolean
      admin?: { hidden?: boolean; disabled?: boolean }
      fields?: F[]
      tabs?: F[]
    }
    const walk = (slug: string, fields: F[]) => {
      for (const f of fields) {
        if (f.hidden || f.admin?.hidden || f.admin?.disabled || f.type === 'ui') continue
        const where = `${slug}.${f.name ?? f.type}`
        // ID is the same word in Ukrainian
        if (f.name && f.name !== 'id' && f.type !== 'row' && f.type !== 'tabs') {
          check(where, f.label ?? f.name)
        }
        if (f.type === 'array' || f.type === 'blocks')
          check(`${where} (рядок)`, f.labels?.singular ?? f.name)
        if (f.fields) walk(slug, f.fields)
        if (f.tabs) walk(slug, f.tabs)
      }
    }
    for (const { config: c } of Object.values(payload.collections)) {
      if (c.slug.startsWith('payload-')) continue
      check(`${c.slug} (колекція)`, c.labels.plural)
      walk(c.slug, c.fields as unknown as F[])
    }
    expect(english).toEqual([])
  })

  it('the account icon is drawn locally, not fetched from Gravatar with an English alt', () => {
    expect(payload.config.admin.avatar).toBe('default')
  })

  it("lists show only the teacher's own documents", async () => {
    const base = payload.collections.courses.config.admin.baseFilter!
    expect(await base(listArgs(olena))).toEqual({ owner: { equals: olena.id } })
    expect(await base(listArgs(maria))).toBeNull()
    expect(await payload.collections.lessons.config.admin.baseFilter!(listArgs(olena))).toEqual({
      'course.owner': { equals: olena.id },
    })
    for (const slug of ['tests', 'enrollments', 'test-attempts'] as const) {
      expect(await payload.collections[slug].config.admin.baseFilter!(listArgs(olena))).toEqual({
        'course.owner': { equals: olena.id },
      })
    }
  })

  it('course pickers offer own courses to teachers and do not restrict anyone else', async () => {
    for (const [slug, name] of [
      ['lessons', 'course'],
      ['tests', 'course'],
      ['enrollments', 'course'],
      ['test-attempts', 'course'],
    ] as const) {
      const opts = filterOf(slug, name)
      expect(await opts({ user: olena } as FilterOptionsProps)).toEqual({
        owner: { equals: olena.id },
      })
      expect(await opts({ user: maria } as FilterOptionsProps)).toBe(true)
      expect(await opts({ user: undefined } as unknown as FilterOptionsProps)).toBe(true)
    }
    const testOpts = filterOf('test-attempts', 'test')
    expect(await testOpts({ user: olena } as FilterOptionsProps)).toEqual({
      'course.owner': { equals: olena.id },
    })
  })

  it("the superadmin's lists and course pickers are not filtered", async () => {
    for (const slug of ['courses', 'lessons', 'tests', 'enrollments', 'test-attempts'] as const) {
      expect(await payload.collections[slug].config.admin.baseFilter!(listArgs(SA))).toBeNull()
    }
    for (const [slug, name] of [
      ['lessons', 'course'],
      ['tests', 'course'],
      ['enrollments', 'course'],
      ['test-attempts', 'course'],
      ['test-attempts', 'test'],
    ] as const) {
      expect(await filterOf(slug, name)({ user: SA } as FilterOptionsProps)).toBe(true)
    }
  })

  it('the preview opens the course on the site', async () => {
    const preview = payload.collections.courses.config.admin.preview!
    expect(await preview({ id: 5 }, { locale: '', req: fakeReq(olena), token: null })).toMatch(
      /\/courses\/5$/,
    )
  })

  it('writes without a user and by students still pass the filters', async () => {
    // Lessons are created without a user inside the helper.
    const C = await createCourseFor(payload, T.id, {
      title: 'Фільтри',
      lessons: ['Один'],
      publish: true,
      test: true,
    })
    expect(C.lessonIds).toHaveLength(1)

    expect(await enroll(payload, S, C.id)).toMatchObject({ ok: true })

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
    expect(await submitAttempt(payload, S, C.id, answers)).toMatchObject({ ok: true })
  })
})
