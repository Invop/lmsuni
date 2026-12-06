'use server'

import { refresh } from 'next/cache'
import { redirect } from 'next/navigation'

import type { ActionResult } from '@/components/forms/types'
import { getPayloadClient } from '@/lib/data/payload'
import { enroll } from '@/lib/data/learn-writes'
import { getCurrentUser } from '@/lib/data/session'
import { routes } from '@/lib/routes'

export async function enrollAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const user = await getCurrentUser()
  if (!user) redirect(routes.login)

  const courseId = Number(formData.get('courseId'))
  if (!Number.isSafeInteger(courseId)) return { ok: false, error: 'unknown' }

  const result = await enroll(await getPayloadClient(), user, courseId)
  if (result.ok || result.error === 'already-enrolled') {
    refresh()
    return { ok: true }
  }
  return { ok: false, error: 'unknown' }
}
