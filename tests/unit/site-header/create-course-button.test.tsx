import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { toast } from 'sonner'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { CreateCourseButton } from '@/components/site-header/create-course-button'
import { createCourse } from '@/lib/api/courses'

const push = vi.fn()
vi.mock('next/navigation', () => ({ useRouter: () => ({ push, refresh: vi.fn() }) }))
vi.mock('@/lib/api/courses')
vi.mock('sonner')

async function submitTitle(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: 'Створити курс' }))
  await user.type(await screen.findByLabelText('Назва'), 'Основи JavaScript')
  await user.click(screen.getByRole('button', { name: 'Створити курс' }))
}

describe('CreateCourseButton', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('success: toast and navigation to the editor', async () => {
    vi.mocked(createCourse).mockResolvedValue({ ok: true, id: 42 })
    const user = userEvent.setup()
    render(<CreateCourseButton />)
    await submitTitle(user)
    await vi.waitFor(() => expect(push).toHaveBeenCalledWith('/admin/collections/courses/42'))
    expect(toast.success).toHaveBeenCalledWith('Курс створено як чернетку')
  })

  it('failure: the dialog shows the alert and stays', async () => {
    vi.mocked(createCourse).mockResolvedValue({ ok: false, error: 'unknown' })
    const user = userEvent.setup()
    render(<CreateCourseButton />)
    await submitTitle(user)
    expect(await screen.findByText('Не вдалося створити курс')).toBeInTheDocument()
    expect(push).not.toHaveBeenCalled()
  })
})
