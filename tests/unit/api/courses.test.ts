import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { createCourse } from '@/lib/api/courses'

const json = (status: number, body: unknown = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })

let fetchMock: ReturnType<typeof vi.fn>

beforeEach(() => {
  fetchMock = vi.fn()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('createCourse', () => {
  it('201 → id; надсилає title і description на /api/courses', async () => {
    fetchMock.mockResolvedValueOnce(json(201, { doc: { id: 42 } }))
    expect(await createCourse({ title: 'Алгоритми', description: '' })).toEqual({
      ok: true,
      id: 42,
    })
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/courses',
      expect.objectContaining({
        method: 'POST',
        credentials: 'same-origin',
        body: JSON.stringify({ title: 'Алгоритми', description: '' }),
      }),
    )
  })

  it('403 → unknown', async () => {
    fetchMock.mockResolvedValueOnce(json(403))
    expect(await createCourse({ title: 'A', description: '' })).toEqual({
      ok: false,
      error: 'unknown',
    })
  })

  it('201 без числового id → unknown', async () => {
    fetchMock.mockResolvedValueOnce(json(201, { doc: {} }))
    expect(await createCourse({ title: 'A', description: '' })).toEqual({
      ok: false,
      error: 'unknown',
    })
  })

  it('відхилений fetch → unknown', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'))
    expect(await createCourse({ title: 'A', description: '' })).toEqual({
      ok: false,
      error: 'unknown',
    })
  })
})
