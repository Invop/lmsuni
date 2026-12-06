'use server'

import { refresh } from 'next/cache'
import { redirect } from 'next/navigation'

import type { ActionResult } from '@/components/forms/types'
import { enroll, setLessonDone } from '@/lib/data/learn-writes'
import { getPayloadClient } from '@/lib/data/payload'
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

export async function setLessonDoneAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const user = await getCurrentUser()
  if (!user) redirect(routes.login)

  const lessonId = Number(formData.get('lessonId'))
  const done = formData.get('done')
  if (!Number.isSafeInteger(lessonId) || (done !== 'true' && done !== 'false')) {
    return { ok: false, error: 'unknown' }
  }

  const result = await setLessonDone(await getPayloadClient(), user, lessonId, done === 'true')
  if (!result.ok) return { ok: false, error: 'unknown' }
  refresh()
  return { ok: true }
}
