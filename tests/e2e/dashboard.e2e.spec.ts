import { test, expect } from '@playwright/test'
import { waitForHydration } from './hydration'

const BASE = 'http://localhost:3000'

test.describe('Dashboard and end-to-end flows', () => {
  test('guest is sent to login', async ({ page }) => {
    await page.goto(`${BASE}/dashboard`)
    await expect(page).toHaveURL(/\/login$/)
  })

  test('flow 1: catalog → course → login → dashboard', async ({ page }) => {
    await page.goto(`${BASE}/courses`)
    await page.getByRole('link', { name: /Основи JavaScript/ }).click()
    await page.getByRole('link', { name: 'Увійдіть, щоб записатися' }).click()
    await waitForHydration(page)
    await page.getByLabel('Email').fill('maria@lms.local')
    await page.getByLabel('Пароль').fill('password123')
    await page.getByRole('button', { name: 'Увійти' }).click()
    await expect(page).toHaveURL(/\/dashboard$/)
    // the toast, not «Ви увійшли як …»
    await expect(page.getByText('Ви увійшли', { exact: true })).toBeVisible()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Мої курси')
    const card = page.getByRole('link', { name: /Основи JavaScript/ })
    await expect(card).toContainText(/40\s%/)
    await expect(card).toContainText('Пройдено 2 з 4 уроків')
    await expect(card).toContainText(/Тест 67\s%/)
    await expect(card).toContainText('Не складено')
    // signed in: /login bounces back, header shows the student variant
    await page.goto(`${BASE}/login`)
    await expect(page).toHaveURL(/\/dashboard$/)
    await waitForHydration(page, 'button[aria-label="Меню користувача"]')
    await page.getByRole('button', { name: 'Меню користувача' }).click()
    await page.getByRole('menuitem', { name: 'Вийти' }).click()
    await expect(page).toHaveURL(/\/courses$/)
    await expect(page.getByRole('link', { name: 'Увійти' })).toBeVisible()
  })

  test('teacher is sent to the interim course list', async ({ page }) => {
    await page.goto(`${BASE}/login`)
    await waitForHydration(page)
    await page.getByLabel('Email').fill('olena@lms.local')
    await page.getByLabel('Пароль').fill('password123')
    await page.getByRole('button', { name: 'Увійти' }).click()
    // the first hit of the Payload admin compiles on demand in dev, so allow extra time
    await expect(page).toHaveURL(/\/admin\/collections\/courses/, { timeout: 30_000 })
  })
})
