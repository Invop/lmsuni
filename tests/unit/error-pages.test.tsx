import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import FrontendError from '@/app/(frontend)/error'
import SiteError from '@/app/(frontend)/(site)/error'
import GlobalError from '@/app/global-error'

// Next's default error screens are English («This page couldn’t load», «Reload»): the site
// replaces each of them with a Ukrainian one.
describe.each([
  ['site pages', SiteError],
  ['the site layout and /dev', FrontendError],
])('error boundary for %s', (_, ErrorPage) => {
  it('explains the failure in Ukrainian and retries', async () => {
    const retry = vi.fn()
    render(<ErrorPage error={new Error('boom')} retry={retry} />)
    const alert = screen.getByRole('alert')
    expect(alert).toHaveTextContent('Не вдалося завантажити сторінку')
    expect(alert).toHaveTextContent('Спробуйте ще раз або поверніться до каталогу.')
    expect(alert).not.toHaveTextContent('boom')
    expect(screen.getByRole('link', { name: 'До каталогу' })).toHaveAttribute('href', '/courses')
    await userEvent.click(screen.getByRole('button', { name: 'Спробувати ще раз' }))
    expect(retry).toHaveBeenCalledOnce()
  })
})

describe('global error (root layout failed)', () => {
  it('renders its own Ukrainian document', () => {
    const html = renderToStaticMarkup(<GlobalError error={new Error('boom')} retry={() => {}} />)
    expect(html).toContain('<html lang="uk">')
    expect(html).toContain('<title>Помилка · LMS</title>')
    expect(html).toContain('Не вдалося завантажити сторінку')
    expect(html).toContain('Спробувати ще раз')
    expect(html).toContain('href="/courses"')
    expect(html).not.toMatch(/couldn.t load|Reload|boom/)
  })
})
