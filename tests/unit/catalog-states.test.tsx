import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'

import CatalogError from '@/app/(frontend)/(site)/courses/(catalog)/error'
import CatalogLoading from '@/app/(frontend)/(site)/courses/(catalog)/loading'

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams('q=дизайн'),
}))

it('error state retries', async () => {
  const retry = vi.fn()
  render(<CatalogError error={new Error('x')} retry={retry} />)
  expect(screen.getByRole('alert')).toHaveTextContent('Не вдалося завантажити курси')
  await userEvent.click(screen.getByRole('button', { name: 'Спробувати ще раз' }))
  expect(screen.getByRole('alert')).toContainElement(
    screen.getByRole('button', { name: 'Спробувати ще раз' }),
  )
  expect(retry).toHaveBeenCalledOnce()
  expect(screen.getByLabelText('Пошук за назвою курсу')).toHaveValue('дизайн')
})

it('loading shows six skeleton cards', () => {
  const { container } = render(<CatalogLoading />)
  expect(container.querySelectorAll('[aria-busy="true"] > *')).toHaveLength(6)
  expect(screen.getByLabelText('Пошук за назвою курсу')).toBeDisabled()
})

it('loading skeleton matches the mockup: tall title bar, borderless footer', () => {
  const { container } = render(<CatalogLoading />)
  const card = container.querySelector('[aria-busy="true"] > *')!
  expect(card.querySelector('[data-slot="skeleton"]')).toHaveClass('h-5')
  expect(card.querySelectorAll('[data-slot="skeleton"][class~="h-3.5"]')).toHaveLength(4)
  expect(card.querySelector('.border-t')).toBeNull()
})
