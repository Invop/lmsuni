import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { RegisterForm } from '@/components/forms/register-form'

const ok = {
  name: 'Олена Коваль',
  email: 'olena.koval@example.com',
  password: 'olena-2026',
  confirmPassword: 'olena-2026',
}

describe('RegisterForm', () => {
  it('posts natively before hydration, so values never reach the URL', () => {
    const { container } = render(<RegisterForm onSubmit={vi.fn()} />)
    expect(container.querySelector('form')).toHaveAttribute('method', 'post')
  })

  it('shows every rule at once in the «errors» preview', async () => {
    render(
      <RegisterForm
        onSubmit={vi.fn()}
        preview="errors"
        defaultValues={{
          name: 'О',
          email: 'olena.koval@',
          password: '1234567',
          confirmPassword: '12345678',
        }}
      />,
    )
    for (const m of [
      "Ім'я має містити від 2 до 60 символів",
      'Введіть коректний email, наприклад name@example.com',
      'Пароль має містити щонайменше 8 символів',
      'Паролі не збігаються',
    ]) {
      expect(await screen.findByText(m)).toBeInTheDocument()
    }
    expect(screen.getByText("Ім'я", { selector: 'label' })).toHaveAttribute('data-error', 'true')
    expect(screen.queryByText('Щонайменше 8 символів')).not.toBeInTheDocument()
  })

  it('shows the password hint while the field has no error', () => {
    render(<RegisterForm onSubmit={vi.fn()} />)
    expect(screen.getByText('Щонайменше 8 символів')).toBeInTheDocument()
  })

  it('submits trimmed values once', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn(async () => ({ ok: true as const }))
    render(<RegisterForm onSubmit={onSubmit} />)
    await user.type(screen.getByLabelText("Ім'я"), '  Олена Коваль  ')
    await user.type(screen.getByLabelText('Email'), ' olena.koval@example.com ')
    await user.type(screen.getByLabelText('Пароль'), ok.password)
    await user.type(screen.getByLabelText('Повтор пароля'), ok.confirmPassword)
    await user.click(screen.getByRole('button', { name: 'Зареєструватися' }))
    expect(onSubmit).toHaveBeenCalledTimes(1)
    expect(onSubmit).toHaveBeenCalledWith(ok)
  })

  it('email taken → message with a link to /login under Email', async () => {
    const user = userEvent.setup()
    render(
      <RegisterForm
        onSubmit={async () => ({ ok: false, error: 'email-taken' })}
        defaultValues={ok}
      />,
    )
    await user.click(screen.getByRole('button', { name: 'Зареєструватися' }))
    expect(await screen.findByText(/Цей email уже зареєстровано\./)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Увійти' })).toHaveAttribute('href', '/login')
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true')
  })

  it('editing the email clears the «email taken» message', async () => {
    const user = userEvent.setup()
    render(
      <RegisterForm
        onSubmit={async () => ({ ok: false, error: 'email-taken' })}
        defaultValues={ok}
      />,
    )
    await user.click(screen.getByRole('button', { name: 'Зареєструватися' }))
    await screen.findByText(/Цей email уже зареєстровано\./)
    await user.type(screen.getByLabelText('Email'), 'x')
    expect(screen.queryByText(/Цей email уже зареєстровано\./)).not.toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'false')
  })

  it('«server» preview shows the email-taken message', async () => {
    render(<RegisterForm onSubmit={vi.fn()} preview="server" defaultValues={ok} />)
    expect(await screen.findByText(/Цей email уже зареєстровано\./)).toBeInTheDocument()
  })

  it('pending: «Реєструємо…», disabled, no second call', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn(() => new Promise<never>(() => {}))
    render(<RegisterForm onSubmit={onSubmit} defaultValues={ok} />)
    await user.click(screen.getByRole('button', { name: 'Зареєструватися' }))
    const pending = await screen.findByRole('button', { name: 'Реєструємо…' })
    expect(pending).toBeDisabled()
    await user.click(pending)
    expect(onSubmit).toHaveBeenCalledTimes(1)
  })

  it('«submitting» preview disables the button and keeps values', () => {
    render(<RegisterForm onSubmit={vi.fn()} preview="submitting" defaultValues={ok} />)
    expect(screen.getByRole('button', { name: 'Реєструємо…' })).toBeDisabled()
    expect(screen.getByLabelText('Email')).toHaveValue(ok.email)
  })

  it('success panel', async () => {
    render(<RegisterForm onSubmit={vi.fn()} preview="success" defaultValues={ok} />)
    expect(screen.getByText('Обліковий запис створено')).toBeInTheDocument()
    expect(screen.getByText(/Ви увійшли як/)).toHaveTextContent(
      'Ви увійшли як olena.koval@example.com. Переходимо до кабінету…',
    )
  })

  it('unknown error → «Не вдалося зареєструватися. Спробуйте ще раз.» alert', async () => {
    const user = userEvent.setup()
    render(
      <RegisterForm onSubmit={async () => ({ ok: false, error: 'unknown' })} defaultValues={ok} />,
    )
    await user.click(screen.getByRole('button', { name: 'Зареєструватися' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Не вдалося зареєструватися. Спробуйте ще раз.',
    )
  })

  it('a rejected onSubmit ends in the alert, not an endless spinner', async () => {
    const user = userEvent.setup()
    render(
      <RegisterForm onSubmit={() => Promise.reject(new TypeError('network'))} defaultValues={ok} />,
    )
    await user.click(screen.getByRole('button', { name: 'Зареєструватися' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Не вдалося зареєструватися')
    expect(screen.getByRole('button', { name: 'Зареєструватися' })).toBeEnabled()
  })
})
