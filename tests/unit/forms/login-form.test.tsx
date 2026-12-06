import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { LoginForm } from '@/components/forms/login-form'

const creds = { email: 'olena.koval@example.com', password: 'olena-2026' }

describe('LoginForm', () => {
  it('posts natively before hydration, so values never reach the URL', () => {
    const { container } = render(<LoginForm onSubmit={vi.fn()} />)
    expect(container.querySelector('form')).toHaveAttribute('method', 'post')
  })

  it('empty submit → «Вкажіть email», «Вкажіть пароль», no call', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    render(<LoginForm onSubmit={onSubmit} />)
    await user.click(screen.getByRole('button', { name: 'Увійти' }))
    expect(await screen.findByText('Вкажіть email')).toBeInTheDocument()
    expect(screen.getByText('Вкажіть пароль')).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('submits the typed values', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn(async () => ({ ok: true as const }))
    render(<LoginForm onSubmit={onSubmit} />)
    await user.type(screen.getByLabelText('Email'), creds.email)
    await user.type(screen.getByLabelText('Пароль'), creds.password)
    await user.click(screen.getByRole('button', { name: 'Увійти' }))
    expect(onSubmit).toHaveBeenCalledTimes(1)
    expect(onSubmit).toHaveBeenCalledWith(creds)
  })

  it('invalid credentials → alert above the form, values kept', async () => {
    const user = userEvent.setup()
    render(
      <LoginForm
        onSubmit={async () => ({ ok: false, error: 'invalid-credentials' })}
        defaultValues={creds}
      />,
    )
    await user.click(screen.getByRole('button', { name: 'Увійти' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Невірний email або пароль')
    expect(screen.getByLabelText('Email')).toHaveValue(creds.email)
    expect(screen.getByLabelText('Пароль')).toHaveValue(creds.password)
  })

  it('locked → «Забагато невдалих спроб входу»', async () => {
    const user = userEvent.setup()
    render(
      <LoginForm onSubmit={async () => ({ ok: false, error: 'locked' })} defaultValues={creds} />,
    )
    await user.click(screen.getByRole('button', { name: 'Увійти' }))
    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Забагато невдалих спроб входу')
    expect(alert).toHaveTextContent('Вхід тимчасово заблоковано. Спробуйте пізніше.')
  })

  it('unknown → «Не вдалося увійти. Спробуйте ще раз.»', async () => {
    const user = userEvent.setup()
    render(
      <LoginForm onSubmit={async () => ({ ok: false, error: 'unknown' })} defaultValues={creds} />,
    )
    await user.click(screen.getByRole('button', { name: 'Увійти' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Не вдалося увійти. Спробуйте ще раз.',
    )
  })

  it('«server» preview shows the invalid-credentials alert', () => {
    render(<LoginForm onSubmit={vi.fn()} preview="server" defaultValues={creds} />)
    expect(screen.getByRole('alert')).toHaveTextContent('Невірний email або пароль')
  })

  it('«errors» preview shows the empty-field messages', async () => {
    render(<LoginForm onSubmit={vi.fn()} preview="errors" />)
    expect(await screen.findByText('Вкажіть email')).toBeInTheDocument()
    expect(screen.getByText('Вкажіть пароль')).toBeInTheDocument()
  })

  it('submitting shows «Входимо…»; success shows «Вхід виконано»', () => {
    const { unmount } = render(
      <LoginForm onSubmit={vi.fn()} preview="submitting" defaultValues={creds} />,
    )
    expect(screen.getByRole('button', { name: 'Входимо…' })).toBeDisabled()
    unmount()
    render(<LoginForm onSubmit={vi.fn()} preview="success" defaultValues={creds} />)
    expect(screen.getByText('Вхід виконано')).toBeInTheDocument()
    expect(screen.getByText(/Ви увійшли як/)).toHaveTextContent(
      'Ви увійшли як olena.koval@example.com. Переходимо до кабінету…',
    )
  })
})
