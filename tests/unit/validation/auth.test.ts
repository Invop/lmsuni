import { describe, expect, it } from 'vitest'

import { loginSchema, registerSchema } from '@/lib/validation/auth'

import { errorsOf } from './errors-of'

describe('registerSchema', () => {
  it('показує всі чотири помилки одразу', () => {
    expect(
      errorsOf(registerSchema, {
        name: 'О',
        email: 'olena.koval@',
        password: '1234567',
        confirmPassword: '12345678',
      }),
    ).toEqual({
      name: "Ім'я має містити від 2 до 60 символів",
      email: 'Введіть коректний email, наприклад name@example.com',
      password: 'Пароль має містити щонайменше 8 символів',
      confirmPassword: 'Паролі не збігаються',
    })
  })

  it("відхиляє задовге ім'я", () => {
    expect(
      errorsOf(registerSchema, {
        name: 'x'.repeat(61),
        email: 'a@b.co',
        password: '12345678',
        confirmPassword: '12345678',
      }),
    ).toHaveProperty('name')
  })

  it("обрізає ім'я та email, але не паролі", () => {
    expect(
      registerSchema.parse({
        name: '  Олена Коваль ',
        email: ' olena.koval@example.com ',
        password: ' olena-2026',
        confirmPassword: ' olena-2026',
      }),
    ).toEqual({
      name: 'Олена Коваль',
      email: 'olena.koval@example.com',
      password: ' olena-2026',
      confirmPassword: ' olena-2026',
    })
  })

  it('порожній email має те саме повідомлення про формат', () => {
    expect(
      errorsOf(registerSchema, {
        name: 'Олена',
        email: '   ',
        password: '12345678',
        confirmPassword: '12345678',
      }),
    ).toEqual({ email: 'Введіть коректний email, наприклад name@example.com' })
  })
})

describe('loginSchema', () => {
  it('вимагає email і пароль', () => {
    expect(errorsOf(loginSchema, { email: '   ', password: '' })).toEqual({
      email: 'Вкажіть email',
      password: 'Вкажіть пароль',
    })
  })

  it('не перевіряє формат email', () => {
    expect(loginSchema.safeParse({ email: 'не-email', password: 'x' }).success).toBe(true)
  })
})
