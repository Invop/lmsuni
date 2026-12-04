import { test, expect } from '@playwright/test'

const BASE = 'http://localhost:3000'

test.describe('Course page (seeded DB, guest)', () => {
  test('guest opens a course from the catalog and goes to login', async ({ page }) => {
    await page.goto(`${BASE}/courses`)
    await page.getByRole('link', { name: /Основи JavaScript/ }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Основи JavaScript')
    await expect(page.getByRole('heading', { name: 'Програма курсу' })).toBeVisible()
    await expect(page.getByRole('img', { name: 'Доступно після запису' })).toHaveCount(5)
    await page.getByRole('link', { name: 'Увійдіть, щоб записатися' }).click()
    await expect(page).toHaveURL(/\/login$/)
  })

  for (const id of ['abc', '999999']) {
    test(`/courses/${id} is a 404`, async ({ page }) => {
      const res = await page.goto(`${BASE}/courses/${id}`)
      expect(res?.status()).toBe(404)
      await expect(page.getByRole('heading', { name: 'Сторінку не знайдено' })).toBeVisible()
    })
  }
})
