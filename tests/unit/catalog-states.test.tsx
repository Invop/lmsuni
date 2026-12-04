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
  expect(retry).toHaveBeenCalledOnce()
  expect(screen.getByLabelText('Пошук за назвою курсу')).toHaveValue('дизайн')
})

it('loading shows six skeleton cards', () => {
  const { container } = render(<CatalogLoading />)
  expect(container.querySelectorAll('[aria-busy="true"] > *')).toHaveLength(6)
  expect(screen.getByLabelText('Пошук за назвою курсу')).toBeDisabled()
})
