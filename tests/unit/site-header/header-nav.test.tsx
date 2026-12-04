import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { HeaderNav } from '@/components/site-header/header-nav'

const pathname = vi.hoisted(() => ({ value: '/courses' }))
vi.mock('next/navigation', () => ({ usePathname: () => pathname.value }))

describe('HeaderNav', () => {
  beforeEach(() => {
    pathname.value = '/courses'
  })

  it('«Каталог» is current on /courses/5', () => {
    pathname.value = '/courses/5'
    render(<HeaderNav signedIn />)
    expect(screen.getByRole('link', { name: 'Каталог' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Мій кабінет' })).not.toHaveAttribute('aria-current')
  })

  it('«Мій кабінет» is current on /dashboard', () => {
    pathname.value = '/dashboard'
    render(<HeaderNav signedIn />)
    expect(screen.getByRole('link', { name: 'Мій кабінет' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(screen.getByRole('link', { name: 'Каталог' })).not.toHaveAttribute('aria-current')
  })

  it('guest sees only «Каталог»', () => {
    render(<HeaderNav signedIn={false} />)
    expect(screen.getByRole('navigation', { name: 'Основна навігація' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Мій кабінет' })).not.toBeInTheDocument()
  })
})
