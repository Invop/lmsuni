'use server'

import { refresh } from 'next/cache'
import { redirect } from 'next/navigation'

import type { QuizAttemptResult } from '@/components/forms/quiz-take-form'
import type { ActionResult } from '@/components/forms/types'
import { enroll, setLessonDone, submitAttempt } from '@/lib/data/learn-writes'
import { getPayloadClient } from '@/lib/data/payload'
import { getCurrentUser } from '@/lib/data/session'
import { routes } from '@/lib/routes'
import { attemptAnswersSchema, type QuizAnswer } from '@/lib/validation/quiz-take'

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

export async function submitTestAction(
  courseId: number,
  answers: QuizAnswer[],
): Promise<ActionResult<never, QuizAttemptResult>> {
  const user = await getCurrentUser()
  if (!user) redirect(routes.login)

  const parsed = attemptAnswersSchema.safeParse(answers)
  if (!Number.isSafeInteger(courseId) || !parsed.success) return { ok: false, error: 'unknown' }

  const result = await submitAttempt(await getPayloadClient(), user, courseId, parsed.data)
  if (!result.ok) return { ok: false, error: 'unknown' }
  refresh()
  return { ok: true, score: result.score, correct: result.correct, total: result.total }
}
