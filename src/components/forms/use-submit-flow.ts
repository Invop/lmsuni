'use client'

import { useCallback, useRef, useState } from 'react'

import type { ActionResult, FormPreview } from './types'

type Status = 'idle' | 'submitting' | 'success'

export function useSubmitFlow<E extends string = never>(
  opts: { preview?: FormPreview; previewError?: E } = {},
) {
  const { preview, previewError } = opts
  const [status, setStatus] = useState<Status>(
    preview === 'submitting' ? 'submitting' : preview === 'success' ? 'success' : 'idle',
  )
  const [error, setError] = useState<E | 'unknown' | null>(
    preview === 'server' ? (previewError ?? 'unknown') : null,
  )
  const pending = useRef(false)

  const run = useCallback(
    async <D extends object>(
      action: () => Promise<ActionResult<E, D>>,
    ): Promise<ActionResult<E, D> | null> => {
      if (pending.current) return null
      pending.current = true
      setStatus('submitting')
      setError(null)
      try {
        const result = await action()
        if (result.ok) {
          setStatus('success')
        } else {
          setStatus('idle')
          setError(result.error)
        }
        return result
      } catch {
        setStatus('idle')
        setError('unknown')
        return { ok: false, error: 'unknown' }
      } finally {
        pending.current = false
      }
    },
    [],
  )

  const reset = useCallback(() => {
    setStatus('idle')
    setError(null)
  }, [])

  return { status, error, run, reset }
}
