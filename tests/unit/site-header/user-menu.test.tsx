import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { UserMenu } from '@/components/site-header/user-menu'
import { logoutUser } from '@/lib/api/auth'

const push = vi.fn()
const refresh = vi.fn()
vi.mock('next/navigation', () => ({ useRouter: () => ({ push, refresh }) }))
vi.mock('@/lib/api/auth')

describe('UserMenu', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('shows identity and logs out', async () => {
    vi.mocked(logoutUser).mockResolvedValue(undefined)
    const user = userEvent.setup()
    render(<UserMenu name="Марія Шевченко" email="maria@lms.local" />)
    await user.click(screen.getByRole('button', { name: 'Меню користувача' }))
    expect(screen.getByText('Марія Шевченко')).toBeInTheDocument()
    expect(screen.getByText('maria@lms.local')).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: 'Мій кабінет' })).toHaveAttribute(
      'href',
      '/dashboard',
    )
    await user.click(screen.getByRole('menuitem', { name: 'Вийти' }))
    expect(logoutUser).toHaveBeenCalled()
    expect(push).toHaveBeenCalledWith('/courses')
    expect(refresh).toHaveBeenCalled()
  })

  it('still leaves when logout throws', async () => {
    vi.mocked(logoutUser).mockRejectedValue(new Error('network'))
    const user = userEvent.setup()
    render(<UserMenu name="Марія Шевченко" email="maria@lms.local" />)
    await user.click(screen.getByRole('button', { name: 'Меню користувача' }))
    await user.click(screen.getByRole('menuitem', { name: 'Вийти' }))
    expect(push).toHaveBeenCalledWith('/courses')
    expect(refresh).toHaveBeenCalled()
  })
})
