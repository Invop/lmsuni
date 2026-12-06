import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { SiteHeader } from '@/components/site-header/site-header'

vi.mock('next/navigation', () => ({
  usePathname: () => '/courses',
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}))
vi.mock('@/lib/api/auth')
vi.mock('sonner')

describe('SiteHeader', () => {
  it('guest header', () => {
    render(<SiteHeader user={null} />)
    expect(screen.getByRole('link', { name: 'LMS' })).toHaveAttribute('href', '/courses')
    expect(screen.getByRole('link', { name: 'LMS' }).querySelector('svg')).toHaveAttribute(
      'width',
      '20',
    )
    expect(screen.getByRole('link', { name: 'Увійти' })).toHaveAttribute('href', '/login')
    expect(screen.getByRole('link', { name: 'Зареєструватися' })).toHaveAttribute(
      'href',
      '/register',
    )
    expect(screen.queryByRole('link', { name: 'Мій кабінет' })).not.toBeInTheDocument()
  })

  it('student header: avatar initials, no «Створити курс»', () => {
    render(<SiteHeader user={{ name: 'Марія Шевченко', email: 'maria@lms.local', role: 'user' }} />)
    expect(screen.getByRole('button', { name: 'Меню користувача' })).toHaveTextContent('МШ')
    expect(screen.getByRole('link', { name: 'Мій кабінет' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Створити курс' })).not.toBeInTheDocument()
  })

  it('superadmin header has «Створити курс»', () => {
    render(
      <SiteHeader
        user={{ name: 'Адміністратор платформи', email: 'admin@lms.local', role: 'superadmin' }}
      />,
    )
    expect(screen.getByRole('link', { name: 'Створити курс' })).toHaveAttribute(
      'href',
      '/admin/collections/courses/create',
    )
  })

  it('teacher header has «Створити курс»', () => {
    render(<SiteHeader user={{ name: 'Іван Петренко', email: 'ivan@lms.local', role: 'admin' }} />)
    expect(screen.getByRole('link', { name: 'Створити курс' })).toHaveAttribute(
      'href',
      '/admin/collections/courses/create',
    )
  })
})
