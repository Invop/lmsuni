import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { toast } from 'sonner'
import { beforeEach, expect, it, vi } from 'vitest'

import { loginUser, registerUser } from '@/lib/api/auth'

import { LoginPageForm } from '@/app/(frontend)/(site)/login/login-page-form'
import { RegisterPageForm } from '@/app/(frontend)/(site)/register/register-page-form'

const { push, refresh } = vi.hoisted(() => ({ push: vi.fn(), refresh: vi.fn() }))
vi.mock('next/navigation', () => ({ useRouter: () => ({ push, refresh }) }))
vi.mock('sonner', () => ({ toast: { success: vi.fn() } }))
vi.mock('@/lib/api/auth', () => ({ loginUser: vi.fn(), registerUser: vi.fn() }))

beforeEach(() => vi.clearAllMocks())

async function fillLogin() {
  const user = userEvent.setup()
  await user.type(screen.getByLabelText('Email'), 'maria@lms.local')
  await user.type(screen.getByLabelText('Пароль'), 'password123')
  await user.click(screen.getByRole('button', { name: 'Увійти' }))
}

async function fillRegister() {
  const user = userEvent.setup()
  await user.type(screen.getByLabelText("Ім'я"), 'Марія Шевченко')
  await user.type(screen.getByLabelText('Email'), 'new@lms.local')
  await user.type(screen.getByLabelText('Пароль', { exact: true }), 'password123')
  await user.type(screen.getByLabelText('Повтор пароля'), 'password123')
  await user.click(screen.getByRole('button', { name: 'Зареєструватися' }))
}

it('login success toasts and goes to the dashboard', async () => {
  vi.mocked(loginUser).mockResolvedValue({ ok: true })
  render(<LoginPageForm />)
  await fillLogin()
  await waitFor(() => expect(push).toHaveBeenCalledWith('/dashboard'))
  expect(toast.success).toHaveBeenCalledWith('Ви увійшли')
  expect(refresh).toHaveBeenCalled()
})

it('registration success logs in and goes to the dashboard', async () => {
  vi.mocked(registerUser).mockResolvedValue({ ok: true, loggedIn: true })
  render(<RegisterPageForm />)
  await fillRegister()
  await waitFor(() => expect(push).toHaveBeenCalledWith('/dashboard'))
  expect(toast.success).toHaveBeenCalledWith('Обліковий запис створено')
  expect(refresh).toHaveBeenCalled()
})

it('registration without a session goes to /login', async () => {
  vi.mocked(registerUser).mockResolvedValue({ ok: true, loggedIn: false })
  render(<RegisterPageForm />)
  await fillRegister()
  await waitFor(() => expect(push).toHaveBeenCalledWith('/login'))
  expect(toast.success).toHaveBeenCalledWith('Обліковий запис створено')
})

it('rejected network during login ends in the alert, not a spinner', async () => {
  vi.mocked(loginUser).mockRejectedValue(new TypeError('offline'))
  render(<LoginPageForm />)
  await fillLogin()
  expect(await screen.findByRole('alert')).toHaveTextContent('Не вдалося увійти. Спробуйте ще раз.')
  expect(screen.getByRole('button', { name: 'Увійти' })).toBeEnabled()
  expect(push).not.toHaveBeenCalled()
})
