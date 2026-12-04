import { test, expect } from '@playwright/test'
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
