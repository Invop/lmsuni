// @vitest-environment node
// jose (the login token) rejects the jsdom realm's Uint8Array, so this file runs under node.
import { Forbidden, getPayload, type Payload, type PayloadRequest } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import config from '@/payload.config'
import type { User } from '@/payload-types'
import { Users, firstUserIsSuperAdmin } from '@/collections/Users'

import { createStudent, removeStudent } from '../helpers/student'
import { createSuperAdmin, removeSuperAdmin } from '../helpers/superadmin'
import { createTeacher, removeTeacher } from '../helpers/teacher'

let payload: Payload
let SA: User
let SA2: User
let T: User
let S: User
let S2: User
let S2email: string

const asUser = (user: User | null) => ({ overrideAccess: false as const, user })
const roleError = (message: string) => ({ data: { errors: [{ path: 'role', message }] } })
const fresh = (id: number) => payload.findByID({ collection: 'users', id, overrideAccess: true })

beforeAll(async () => {
  payload = await getPayload({ config })
  SA = (await createSuperAdmin(payload, 'accounts')).user
  SA2 = (await createSuperAdmin(payload, 'accounts-2')).user
  T = (await createTeacher(payload, 'accounts')).user
  S = (await createStudent(payload, 'accounts')).user
  const second = await createStudent(payload, 'accounts-2')
  S2 = second.user
  S2email = second.email
})

afterAll(async () => {
  await removeStudent(payload, S2.id)
  await removeStudent(payload, S.id)
  await removeTeacher(payload, T.id)
  await removeSuperAdmin(payload, SA2.id)
  await removeSuperAdmin(payload, SA.id)
})

describe('who edits whom', () => {
  it('a teacher edits only their own account', async () => {
    for (const data of [
      { name: 'Інше імʼя' },
      { email: `x-${Date.now()}@lms.local` },
      { password: 'new-password' },
      { role: 'admin' as const },
    ]) {
      await expect(
        payload.update({ collection: 'users', id: S.id, data, ...asUser(T) }),
      ).rejects.toBeInstanceOf(Forbidden)
    }
    await expect(
      payload.delete({ collection: 'users', id: S.id, ...asUser(T) }),
    ).rejects.toBeInstanceOf(Forbidden)
    await expect(
      payload.create({
        collection: 'users',
        data: {
          name: 'Новий',
          email: `n-${Date.now()}@lms.local`,
          password: 'password123',
          role: 'user',
        },
        ...asUser(T),
      }),
    ).rejects.toBeInstanceOf(Forbidden)
    // the admin form posts the read-only role back: the role is ignored, the name is saved
    expect(
      await payload.update({
        collection: 'users',
        id: T.id,
        data: { name: 'Викладач Змінений', role: 'user' },
        ...asUser(T),
      }),
    ).toMatchObject({ name: 'Викладач Змінений', role: 'admin' })
  })

  it('a student edits only themselves', async () => {
    await expect(
      payload.update({ collection: 'users', id: S2.id, data: { name: 'Чужий' }, ...asUser(S) }),
    ).rejects.toBeInstanceOf(Forbidden)
    expect(
      await payload.update({
        collection: 'users',
        id: S.id,
        data: { name: 'Студент Змінений', role: 'admin' },
        ...asUser(S),
      }),
    ).toMatchObject({ name: 'Студент Змінений', role: 'user' })
  })

  it('the superadmin edits any account and switches student ↔ teacher', async () => {
    const email = `s-${Date.now()}@lms.local`
    expect(
      await payload.update({
        collection: 'users',
        id: S.id,
        data: { name: 'Змінений Суперадміном', email },
        ...asUser(SA),
      }),
    ).toMatchObject({ name: 'Змінений Суперадміном', email })
    expect(
      (
        await payload.update({
          collection: 'users',
          id: S.id,
          data: { role: 'admin' },
          ...asUser(SA),
        })
      ).role,
    ).toBe('admin')
    expect(
      (
        await payload.update({
          collection: 'users',
          id: S.id,
          data: { role: 'user' },
          ...asUser(SA),
        })
      ).role,
    ).toBe('user')

    const made = await payload.create({
      collection: 'users',
      data: {
        name: 'Створений Викладач',
        email: `m-${Date.now()}@lms.local`,
        password: 'password123',
        role: 'admin',
      },
      ...asUser(SA),
    })
    try {
      expect(made.role).toBe('admin')
    } finally {
      await payload.delete({ collection: 'users', id: made.id, overrideAccess: true })
    }
  })
})

describe('the superadmin role', () => {
  it('nobody grants it by request', async () => {
    const grant = roleError('Роль суперадміна видає лише seed')
    await expect(
      payload.update({
        collection: 'users',
        id: S.id,
        data: { role: 'superadmin' },
        ...asUser(SA),
      }),
    ).rejects.toMatchObject(grant)
    await expect(
      payload.update({ collection: 'users', id: T.id, data: { role: 'superadmin' }, ...asUser(T) }),
    ).rejects.toMatchObject(grant)
    for (const user of [SA, null]) {
      // a superadmin's create and the public registration
      await expect(
        payload.create({
          collection: 'users',
          data: {
            name: 'Хакер',
            email: `h-${Date.now()}@lms.local`,
            password: 'password123',
            role: 'superadmin',
          },
          ...asUser(user),
        }),
      ).rejects.toMatchObject(grant)
    }
    expect((await fresh(S.id)).role).toBe('user')
  })

  it("a superadmin's role is fixed, their profile is not", async () => {
    const fixed = roleError('Роль суперадміна не можна змінити')
    await expect(
      payload.update({ collection: 'users', id: SA2.id, data: { role: 'admin' }, ...asUser(SA) }),
    ).rejects.toMatchObject(fixed)
    await expect(
      payload.update({ collection: 'users', id: SA.id, data: { role: 'user' }, ...asUser(SA) }),
    ).rejects.toMatchObject(fixed)
    expect(
      (
        await payload.update({
          collection: 'users',
          id: SA.id,
          data: { name: 'Новий Суперадмін', role: 'superadmin' },
          ...asUser(SA),
        })
      ).name,
    ).toBe('Новий Суперадмін')
    expect(
      await payload.update({
        collection: 'users',
        id: SA2.id,
        data: { name: 'Другий Суперадмін', password: 'password456' },
        ...asUser(SA),
      }),
    ).toMatchObject({ name: 'Другий Суперадмін', role: 'superadmin' })
  })

  it('the profile is not public', async () => {
    for (const user of [null, S, T]) {
      expect(
        (
          await payload.find({
            collection: 'users',
            where: { id: { equals: SA.id } },
            ...asUser(user),
          })
        ).totalDocs,
      ).toBe(0)
    }
  })
})

describe('sessions, first user, seed, admin', () => {
  it('only the superadmin unlocks an account', async () => {
    // The generated type demands a password; unlock reads the email only.
    const unlockData = { email: S2email } as { email: string; password: string }
    for (const user of [T, S]) {
      await expect(
        payload.unlock({
          collection: 'users',
          data: unlockData,
          overrideAccess: false,
          req: { user },
        }),
      ).rejects.toBeInstanceOf(Forbidden)
    }
    await expect(
      payload.unlock({
        collection: 'users',
        data: unlockData,
        overrideAccess: false,
        req: { user: SA },
      }),
    ).resolves.toBe(true)
  })

  it('a password reset by the superadmin ends the old session', async () => {
    const { token } = await payload.login({
      collection: 'users',
      data: { email: S2email, password: 'password123' },
    })
    const headers = new Headers({ Authorization: `JWT ${token}` })
    expect((await payload.auth({ headers })).user?.id).toBe(S2.id)
    await payload.update({
      collection: 'users',
      id: S2.id,
      data: { password: 'reset-password' },
      ...asUser(SA),
    })
    expect((await payload.auth({ headers })).user).toBeNull()
  })

  it('the first user of an empty database becomes the superadmin', async () => {
    // Справжній ланцюг (доступ до поля прибирає роль гостя → типове 'user' → `firstUserIsSuperAdmin` ставить
    // 'superadmin' → валідація select проходить через siblingData) не виконати на спільній базі, тож заглушка.
    const req = (totalDocs: number) =>
      ({ payload: { count: async () => ({ totalDocs }) } }) as unknown as PayloadRequest
    expect(
      await firstUserIsSuperAdmin({ data: {}, operation: 'create', req: req(0) } as never),
    ).toMatchObject({ role: 'superadmin' })
    expect(
      await firstUserIsSuperAdmin({
        data: { role: 'user' },
        operation: 'create',
        req: req(3),
      } as never),
    ).toMatchObject({ role: 'user' })
  })

  it('the seed account is the superadmin (read-only)', async () => {
    const { docs } = await payload.find({
      collection: 'users',
      where: { email: { equals: 'admin@lms.local' } },
      overrideAccess: true,
    })
    expect(docs[0]).toMatchObject({ name: 'Адміністратор платформи', role: 'superadmin' })
  })

  it('only staff enter the admin; the picker hides «Суперадмін»', async () => {
    const admin = Users.access!.admin as (args: never) => boolean
    const can = (user: User) => admin({ req: { user } } as never)
    expect(can(SA)).toBe(true)
    expect(can(T)).toBe(true)
    expect(can(S)).toBe(false)

    const role = Users.fields.find((f) => 'name' in f && f.name === 'role') as {
      filterOptions: (args: never) => { value: string }[]
      options: { value: string }[]
    }
    const values = (roleValue: string) =>
      role
        .filterOptions({ options: role.options, siblingData: { role: roleValue } } as never)
        .map((o) => o.value)
    expect(values('user')).toEqual(['user', 'admin'])
    expect(values('superadmin')).toEqual(['user', 'admin', 'superadmin'])
  })
})
