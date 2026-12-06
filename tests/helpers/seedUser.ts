import { getPayload } from 'payload'
import config from '../../src/payload.config.js'

export const testUser = {
  name: 'E2E Суперадмін',
  email: 'e2e-admin@lms.local',
  password: 'e2e-password',
  role: 'superadmin' as const,
}

/**
 * Seeds a test superadmin for e2e admin tests.
 */
export async function seedTestUser(): Promise<void> {
  const payload = await getPayload({ config })

  await payload.delete({
    collection: 'users',
    where: { email: { equals: testUser.email } },
  })

  await payload.create({
    collection: 'users',
    data: testUser,
  })
}

/**
 * Cleans up test user after tests
 */
export async function cleanupTestUser(): Promise<void> {
  const payload = await getPayload({ config })

  await payload.delete({
    collection: 'users',
    where: { email: { equals: testUser.email } },
  })
}
