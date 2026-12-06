import type { Payload } from 'payload'

import type { User } from '@/payload-types'

export const SUPERADMIN_PASSWORD = 'password123'

export async function createSuperAdmin(
  payload: Payload,
  tag: string,
): Promise<{ user: User; email: string; password: string }> {
  const email = `e2e-superadmin-${tag}-${Date.now()}@lms.local`
  const user = await payload.create({
    collection: 'users',
    data: {
      email,
      password: SUPERADMIN_PASSWORD,
      name: 'Тестовий Суперадмін',
      role: 'superadmin',
    },
    overrideAccess: true,
  })
  return { user, email, password: SUPERADMIN_PASSWORD }
}

export async function removeSuperAdmin(payload: Payload, userId: number): Promise<void> {
  await payload.delete({ collection: 'users', id: userId, overrideAccess: true })
}
