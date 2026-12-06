import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { toast } from 'sonner'
import { describe, expect, it, vi } from 'vitest'

import { EnrollButton } from '@/components/course/enroll-button'
import { enrollAction } from '@/lib/actions/learn'

vi.mock('@/lib/actions/learn', () => ({ enrollAction: vi.fn() }))
vi.mock('sonner')

describe('EnrollButton', () => {
  it('pending: disabled with «Записуємо…»', async () => {
    let finish: (value: { ok: true }) => void = () => {}
    vi.mocked(enrollAction).mockReturnValue(new Promise((resolve) => (finish = resolve)))
    render(<EnrollButton courseId={5} />)
    await userEvent.click(screen.getByRole('button', { name: 'Записатися' }))
    expect(await screen.findByRole('button', { name: 'Записуємо…' })).toBeDisabled()
    // A never-settling action would keep React's transition queue busy for the next tests.
    await act(async () => finish({ ok: true }))
  })

  it('success toasts', async () => {
    vi.mocked(enrollAction).mockResolvedValue({ ok: true })
    render(<EnrollButton courseId={5} />)
    await userEvent.click(screen.getByRole('button', { name: 'Записатися' }))
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Ви записані на курс'))
  })

  it('failure shows the alert', async () => {
    vi.mocked(enrollAction).mockResolvedValue({ ok: false, error: 'unknown' })
    render(<EnrollButton courseId={5} />)
    await userEvent.click(screen.getByRole('button', { name: 'Записатися' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Не вдалося записатися. Спробуйте ще раз.',
    )
  })
})
