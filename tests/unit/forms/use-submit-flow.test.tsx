import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import type { ActionResult } from '@/components/forms/types'
import { useSubmitFlow } from '@/components/forms/use-submit-flow'

describe('useSubmitFlow', () => {
  it('ignores a second run while the first is pending', async () => {
    const action = vi.fn(() => new Promise<ActionResult>(() => {}))
    const { result } = renderHook(() => useSubmitFlow())
    act(() => {
      void result.current.run(action)
      void result.current.run(action)
    })
    expect(action).toHaveBeenCalledTimes(1)
    expect(result.current.status).toBe('submitting')
  })

  it('a rejected action ends idle with error "unknown"', async () => {
    const { result } = renderHook(() => useSubmitFlow())
    await act(() => result.current.run(() => Promise.reject(new TypeError('network'))))
    expect(result.current).toMatchObject({ status: 'idle', error: 'unknown' })
  })

  it('a typed failure keeps its code; success clears it', async () => {
    const { result } = renderHook(() => useSubmitFlow<'email-taken'>())
    await act(() => result.current.run(async () => ({ ok: false, error: 'email-taken' })))
    expect(result.current).toMatchObject({ status: 'idle', error: 'email-taken' })
    await act(() => result.current.run(async () => ({ ok: true })))
    expect(result.current).toMatchObject({ status: 'success', error: null })
  })

  it('allows a new run after a failure and clears the previous error at start', async () => {
    const { result } = renderHook(() => useSubmitFlow<'email-taken'>())
    await act(() => result.current.run(async () => ({ ok: false, error: 'email-taken' })))
    const action = vi.fn(() => new Promise<ActionResult<'email-taken'>>(() => {}))
    act(() => {
      void result.current.run(action)
    })
    expect(result.current).toMatchObject({ status: 'submitting', error: null })
  })

  it('reset returns to idle without an error', async () => {
    const { result } = renderHook(() => useSubmitFlow())
    await act(() => result.current.run(async () => ({ ok: true })))
    act(() => result.current.reset())
    expect(result.current).toMatchObject({ status: 'idle', error: null })
  })

  it('preview seeds state', () => {
    expect(
      renderHook(() => useSubmitFlow({ preview: 'server', previewError: 'email-taken' })).result
        .current.error,
    ).toBe('email-taken')
    expect(renderHook(() => useSubmitFlow({ preview: 'server' })).result.current.error).toBe(
      'unknown',
    )
    expect(renderHook(() => useSubmitFlow({ preview: 'submitting' })).result.current.status).toBe(
      'submitting',
    )
    expect(renderHook(() => useSubmitFlow({ preview: 'success' })).result.current.status).toBe(
      'success',
    )
  })
})
