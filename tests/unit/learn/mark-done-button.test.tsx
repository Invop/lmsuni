import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { MarkDoneButton } from '@/components/learn/mark-done-button'
import { setLessonDoneAction } from '@/lib/actions/learn'

vi.mock('@/lib/actions/learn', () => ({ setLessonDoneAction: vi.fn() }))

describe('MarkDoneButton', () => {
  it('not done: posts done=true, not pressed', () => {
    const { container } = render(<MarkDoneButton lessonId={13} done={false} />)
    expect(screen.getByRole('button', { name: 'Позначити пройденим' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
    expect(container.querySelector('input[name="done"]')).toHaveValue('true')
    expect(container.querySelector('input[name="lessonId"]')).toHaveValue('13')
  })

  it('done: posts done=false, pressed', () => {
    const { container } = render(<MarkDoneButton lessonId={13} done />)
    expect(screen.getByRole('button', { name: 'Позначити пройденим' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(container.querySelector('input[name="done"]')).toHaveValue('false')
  })

  it('disabled while pending', async () => {
    let finish: (value: { ok: true; courseId: number; done: boolean }) => void = () => {}
    vi.mocked(setLessonDoneAction).mockReturnValue(new Promise((resolve) => (finish = resolve)))
    render(<MarkDoneButton lessonId={13} done={false} />)
    await userEvent.click(screen.getByRole('button', { name: 'Позначити пройденим' }))
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Позначити пройденим' })).toBeDisabled(),
    )
    await act(async () => finish({ ok: true, courseId: 5, done: true }))
  })

  it('reports a failure', async () => {
    vi.mocked(setLessonDoneAction).mockResolvedValue({ ok: false, error: 'unknown' })
    render(<MarkDoneButton lessonId={13} done={false} />)
    await userEvent.click(screen.getByRole('button', { name: 'Позначити пройденим' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Не вдалося зберегти позначку. Спробуйте ще раз.',
    )
  })

  it('a rejected action shows the alert, not a crash, and can be retried', async () => {
    vi.mocked(setLessonDoneAction).mockRejectedValue(new Error('offline'))
    // RTL 16.3 types this option as never against @types/react-dom 19.2; React 19 calls it.
    const onCaughtError = vi.fn()
    render(<MarkDoneButton lessonId={13} done={false} />, { onCaughtError: onCaughtError as never })
    await userEvent.click(screen.getByRole('button', { name: 'Позначити пройденим' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Не вдалося зберегти позначку. Спробуйте ще раз.',
    )
    expect(onCaughtError).toHaveBeenCalledOnce()
    await userEvent.click(screen.getByRole('button', { name: 'Спробувати ще раз' }))
    expect(await screen.findByRole('button', { name: 'Позначити пройденим' })).toBeEnabled()
    expect(screen.queryByRole('alert')).toBeNull()
  })
})
