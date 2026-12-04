import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { CatalogSearch } from '@/components/catalog-search'

const { replace } = vi.hoisted(() => ({ replace: vi.fn() }))
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace }) }))

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  replace.mockClear()
})
afterEach(() => {
  vi.useRealTimers()
})

it('замінює URL із скиданням сторінки', async () => {
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
  render(<CatalogSearch query="" />)
  await user.type(screen.getByLabelText('Пошук за назвою курсу'), 'python')
  act(() => vi.advanceTimersByTime(300))
  expect(replace).toHaveBeenCalledExactlyOnceWith('/courses?q=python', { scroll: false })
})

it('очищення веде на /courses', async () => {
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
  render(<CatalogSearch query="python" />)
  await user.click(screen.getByRole('button', { name: 'Очистити пошук' }))
  expect(replace).toHaveBeenCalledExactlyOnceWith('/courses', { scroll: false })
})

it('форма працює без JS: GET /courses з полем q', () => {
  render(<CatalogSearch query="" />)
  expect(screen.getByRole('search')).toHaveAttribute('action', '/courses')
  expect(screen.getByLabelText('Пошук за назвою курсу')).toHaveAttribute('name', 'q')
})
