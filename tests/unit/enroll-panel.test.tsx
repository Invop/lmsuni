import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { toast } from 'sonner'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { EnrollPanel } from '@/components/course/enroll-panel'
import { enrollAction } from '@/lib/actions/learn'

vi.mock('@/lib/actions/learn', () => ({ enrollAction: vi.fn() }))
vi.mock('sonner')

const panel = (enrolled: boolean) => (
  <EnrollPanel courseId={5} enrolled={enrolled}>
    <p>Ви записані на курс</p>
  </EnrollPanel>
)

beforeEach(() => {
  vi.clearAllMocks()
})

describe('EnrollPanel', () => {
  it('pending: disabled with «Записуємо…»', async () => {
    let finish: (value: { ok: true }) => void = () => {}
    vi.mocked(enrollAction).mockReturnValue(new Promise((resolve) => (finish = resolve)))
    render(panel(false))
    await userEvent.click(screen.getByRole('button', { name: 'Записатися' }))
    expect(await screen.findByRole('button', { name: 'Записуємо…' })).toBeDisabled()
    // A never-settling action would keep React's transition queue busy for the next tests.
    await act(async () => finish({ ok: true }))
  })

  it('success toasts', async () => {
    vi.mocked(enrollAction).mockResolvedValue({ ok: true })
    render(panel(false))
    await userEvent.click(screen.getByRole('button', { name: 'Записатися' }))
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Ви записані на курс'))
  })

  it('success toasts once and survives the refresh to the enrolled block', async () => {
    vi.mocked(enrollAction).mockResolvedValue({ ok: true })
    const { rerender } = render(panel(false))
    await userEvent.click(screen.getByRole('button', { name: 'Записатися' }))
    await waitFor(() => expect(toast.success).toHaveBeenCalled())
    // refresh() re-renders the aside as enrolled
    rerender(panel(true))
    expect(screen.getByText('Ви записані на курс')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Записатися' })).toBeNull()
    expect(toast.success).toHaveBeenCalledExactlyOnceWith('Ви записані на курс')
  })

  it('failure shows the alert', async () => {
    vi.mocked(enrollAction).mockResolvedValue({ ok: false, error: 'unknown' })
    render(panel(false))
    await userEvent.click(screen.getByRole('button', { name: 'Записатися' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Не вдалося записатися. Спробуйте ще раз.',
    )
  })

  it('a rejected action shows the alert, not a crash, and can be retried', async () => {
    vi.mocked(enrollAction).mockRejectedValue(new Error('offline'))
    // RTL 16.3 types this option as never against @types/react-dom 19.2; React 19 calls it.
    const onCaughtError = vi.fn()
    render(panel(false), { onCaughtError: onCaughtError as never })
    await userEvent.click(screen.getByRole('button', { name: 'Записатися' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Не вдалося записатися. Спробуйте ще раз.',
    )
    expect(onCaughtError).toHaveBeenCalledOnce()
    await userEvent.click(screen.getByRole('button', { name: 'Спробувати ще раз' }))
    expect(await screen.findByRole('button', { name: 'Записатися' })).toBeEnabled()
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('enrolled: renders only the enrolled block', () => {
    render(panel(true))
    expect(screen.getByText('Ви записані на курс')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Записатися' })).toBeNull()
  })
})
