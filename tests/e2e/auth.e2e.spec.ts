import { test, expect } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config.js'
import { removeStudent } from '../helpers/student'
import { waitForHydration } from './hydration'

const BASE = 'http://localhost:3000'

// Never submit a wrong password for a seeded account: Payload locks it after 5 failures.
const UNKNOWN_EMAIL = 'nobody@lms.local'

test.describe('Login and registration (guest)', () => {
  test('login validation and wrong password', async ({ page }) => {
    await page.goto(`${BASE}/login`)
    await waitForHydration(page)
    await page.getByRole('button', { name: 'Увійти' }).click()
    await expect(page.getByText('Вкажіть email')).toBeVisible()
    await expect(page.getByText('Вкажіть пароль')).toBeVisible()
    await page.getByLabel('Email').fill(UNKNOWN_EMAIL)
    await page.getByLabel('Пароль').fill('wrong-password')
    await page.getByRole('button', { name: 'Увійти' }).click()
    // Next's route announcer is also role="alert", so filter by text
    await expect(
      page.getByRole('alert').filter({ hasText: 'Невірний email або пароль' }),
    ).toBeVisible()
    await expect(page.getByLabel('Email')).toHaveValue(UNKNOWN_EMAIL)
  })

  test('flow 2: taken email → «Увійти» → login', async ({ page }) => {
    await page.goto(`${BASE}/register`)
    await waitForHydration(page)
    await page.getByLabel("Ім'я").fill('Марія Шевченко')
    await page.getByLabel('Email').fill('maria@lms.local')
    await page.getByLabel('Пароль', { exact: true }).fill('password123')
    await page.getByLabel('Повтор пароля').fill('password123')
    await page.getByRole('button', { name: 'Зареєструватися' }).click()
    const taken = page.getByText('Цей email уже зареєстровано.')
    await expect(taken).toBeVisible()
    await taken.getByRole('link', { name: 'Увійти' }).click()
    await expect(page).toHaveURL(/\/login$/)
  })

  test('registration: field errors, then a new student lands on an empty dashboard', async ({
    page,
  }) => {
    const email = `e2e-register-${Date.now()}@lms.local`
    await page.goto(`${BASE}/register`)
    await waitForHydration(page)
    await page.getByLabel("Ім'я").fill('О')
    await page.getByLabel('Email').fill('not-an-email')
    await page.getByLabel('Пароль', { exact: true }).fill('short')
    await page.getByLabel('Повтор пароля').fill('other')
    await page.getByRole('button', { name: 'Зареєструватися' }).click()
    await expect(page.getByText("Ім'я має містити від 2 до 60 символів")).toBeVisible()
    await expect(
      page.getByText('Введіть коректний email, наприклад name@example.com'),
    ).toBeVisible()
    await expect(page.getByText('Пароль має містити щонайменше 8 символів')).toBeVisible()
    await expect(page.getByText('Паролі не збігаються')).toBeVisible()

    await page.getByLabel("Ім'я").fill('Оксана Мельник')
    await page.getByLabel('Email').fill(email)
    await page.getByLabel('Пароль', { exact: true }).fill('password123')
    await page.getByLabel('Повтор пароля').fill('password123')
    await page.getByRole('button', { name: 'Зареєструватися' }).click()
    // the toast fires before the navigation; on a cold dev server /dashboard may compile longer
    // than the toast lives, so check it first
    await expect(
      page.locator('[data-sonner-toast]').filter({ hasText: 'Обліковий запис створено' }),
    ).toBeVisible()
    await expect(page).toHaveURL(/\/dashboard$/)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Мої курси')
    await expect(page.getByText('Ви ще не записані на жоден курс')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Перейти до каталогу' })).toHaveAttribute(
      'href',
      '/courses',
    )

    // registration always creates a student
    const payload = await getPayload({ config })
    const { docs } = await payload.find({
      collection: 'users',
      where: { email: { equals: email } },
      overrideAccess: true,
    })
    expect(docs.map((u) => u.role)).toEqual(['user'])
    await removeStudent(payload, docs[0].id)
  })
})

test.describe('Login without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test('a pre-hydration submit never puts credentials in the URL', async ({ page }) => {
    await page.goto(`${BASE}/login`)
    await page.getByLabel('Email').fill(UNKNOWN_EMAIL)
    await page.getByLabel('Пароль').fill('some-password-123')
    await page.getByRole('button', { name: 'Увійти' }).click()
    await page.waitForLoadState('load')
    expect(page.url()).not.toContain('password')
    expect(page.url()).not.toContain('some-password-123')
  })
})
