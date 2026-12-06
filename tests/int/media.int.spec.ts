// @vitest-environment node
// jose (the login token) rejects the jsdom realm's Uint8Array, so this file runs under node.
import { Forbidden, getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import config from '@/payload.config'
import type { User } from '@/payload-types'
import { relId } from '@/access'

import { uploadImage } from '../helpers/media'
import { createStudent, removeStudent } from '../helpers/student'
import { createSuperAdmin, removeSuperAdmin } from '../helpers/superadmin'
import { createTeacher, removeTeacher } from '../helpers/teacher'

let payload: Payload
let SA: User
let T: User
let T2: User
let S: User
const created: number[] = []

const asUser = (user: User | null) => ({ overrideAccess: false as const, user })

const upload = async (...args: Parameters<typeof uploadImage>) => {
  const file = await uploadImage(...args)
  created.push(file.id)
  return file
}

beforeAll(async () => {
  payload = await getPayload({ config })
  SA = (await createSuperAdmin(payload, 'media')).user
  T = (await createTeacher(payload, 'media')).user
  T2 = (await createTeacher(payload, 'media-2')).user
  S = (await createStudent(payload, 'media')).user
})

afterAll(async () => {
  for (const id of created) {
    await payload.delete({ collection: 'media', id, overrideAccess: true }).catch(() => null)
  }
  await removeStudent(payload, S.id)
  await removeTeacher(payload, T2.id)
  await removeTeacher(payload, T.id)
  await removeSuperAdmin(payload, SA.id)
})

describe('media ownership', () => {
  it('the uploader becomes the owner, whatever the request says', async () => {
    const file = await upload(payload, T, 'Мій файл', { owner: T2.id })
    expect(relId(file.owner)).toBe(T.id)
    const after = await payload.update({
      collection: 'media',
      id: file.id,
      data: { owner: T2.id },
      ...asUser(SA),
    })
    expect(relId(after.owner)).toBe(T.id)
  })

  it('a teacher changes and deletes only their own files', async () => {
    const mine = await upload(payload, T, 'Мій')
    const theirs = await upload(payload, T2, 'Чужий')
    const orphan = await upload(payload, null, 'Без власника')

    const updated = await payload.update({
      collection: 'media',
      id: mine.id,
      data: { alt: 'Новий опис' },
      ...asUser(T),
    })
    expect(updated.alt).toBe('Новий опис')

    for (const id of [theirs.id, orphan.id]) {
      await expect(
        payload.update({ collection: 'media', id, data: { alt: 'Злам' }, ...asUser(T) }),
      ).rejects.toBeInstanceOf(Forbidden)
      await expect(
        payload.delete({ collection: 'media', id, ...asUser(T) }),
      ).rejects.toBeInstanceOf(Forbidden)
    }

    await payload.delete({ collection: 'media', id: mine.id, ...asUser(T) })
    const gone = await payload.find({
      collection: 'media',
      where: { id: { equals: mine.id } },
      overrideAccess: true,
    })
    expect(gone.totalDocs).toBe(0)
  })

  it('the superadmin changes and deletes any file', async () => {
    const theirs = await upload(payload, T2, 'Чужий')
    const orphan = await upload(payload, null, 'Без власника')

    for (const file of [theirs, orphan]) {
      const updated = await payload.update({
        collection: 'media',
        id: file.id,
        data: { alt: 'Суперадмін' },
        ...asUser(SA),
      })
      expect(updated.alt).toBe('Суперадмін')
    }
    for (const file of [theirs, orphan]) {
      await payload.delete({ collection: 'media', id: file.id, ...asUser(SA) })
    }
    const gone = await payload.find({
      collection: 'media',
      where: { id: { in: [theirs.id, orphan.id] } },
      overrideAccess: true,
    })
    expect(gone.totalDocs).toBe(0)
  })

  it('students do not upload', async () => {
    await expect(uploadImage(payload, S, 'Студентський файл')).rejects.toBeInstanceOf(Forbidden)
  })

  it("a deleted uploader's files stay, without an owner", async () => {
    const t3 = (await createTeacher(payload, 'media-gone')).user
    const file = await upload(payload, t3, 'Файл звільненого')
    await payload.delete({ collection: 'users', id: t3.id, ...asUser(SA) })
    expect(
      (await payload.findByID({ collection: 'media', id: file.id, overrideAccess: true })).owner ??
        null,
    ).toBeNull()
  })
})
