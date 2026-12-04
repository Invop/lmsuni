import { headers } from 'next/headers'
import { cache } from 'react'

import { getPayloadClient } from '@/lib/data/payload'
import type { User } from '@/payload-types'

/** Поточний користувач із cookie запиту; один запит до БД на рендер. Єдиний модуль із `next/headers`. */
export const getCurrentUser: () => Promise<User | null> = cache(async () => {
  const payload = await getPayloadClient()
  const { user } = await payload.auth({ headers: await headers() })
  return user ?? null
})
