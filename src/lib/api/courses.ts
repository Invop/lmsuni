import type { ActionResult } from '@/components/forms/types'
import { readJson } from '@/lib/api/payload-errors'
import type { CourseValues } from '@/lib/validation/course'

export async function createCourse(v: CourseValues): Promise<ActionResult<never, { id: number }>> {
  try {
    const response = await fetch('/api/courses', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: v.title, description: v.description }),
    })
    if (response.status !== 201) return { ok: false, error: 'unknown' }
    const body = (await readJson(response)) as { doc?: { id?: unknown } } | null
    const id = body?.doc?.id
    return typeof id === 'number' ? { ok: true, id } : { ok: false, error: 'unknown' }
  } catch {
    return { ok: false, error: 'unknown' }
  }
}
