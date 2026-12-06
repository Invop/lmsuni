import { expect, test, type Page } from '@playwright/test'

import { signIn } from '../helpers/login'

const BASE = 'http://localhost:3000'

const expectSiteNotFound = async (page: Page) => {
  await expect(page.locator('html')).toHaveAttribute('lang', 'uk')
  await expect(page).toHaveTitle('Сторінку не знайдено · LMS')
  await expect(page.getByRole('heading', { name: 'Сторінку не знайдено' })).toBeVisible()
  await expect(
    page.getByText('Можливо, курс ще не опубліковано або адреса неправильна.'),
  ).toBeVisible()
}

test.describe('404 for unknown addresses', () => {
  for (const path of ['/nonexistent', '/courses/123/abc/def', '/courses/1/lessons']) {
    test(`${path} is a Ukrainian 404 in the site design`, async ({ page }) => {
      const res = await page.goto(`${BASE}${path}`)
      expect(res?.status()).toBe(404)
      await expectSiteNotFound(page)
      // the guest header of the site
      await expect(page.getByRole('link', { name: 'Увійти' })).toBeVisible()
      await page.getByRole('link', { name: 'До каталогу' }).click()
      await expect(page).toHaveURL(/\/courses$/)
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('Каталог курсів')
    })
  }

  test('a signed-in student keeps the header with her menu', async ({ page }) => {
    await signIn(page, 'maria@lms.local', 'password123')
    const res = await page.goto(`${BASE}/nonexistent`)
    expect(res?.status()).toBe(404)
    await expectSiteNotFound(page)
    await expect(page.getByRole('button', { name: 'Меню користувача' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Увійти' })).toHaveCount(0)
  })

  test('an unknown form on /dev/forms is the same Ukrainian 404', async ({ page }) => {
    const res = await page.goto(`${BASE}/dev/forms/nope`)
    expect(res?.status()).toBe(404)
    await expect(page.getByRole('heading', { name: 'Сторінку не знайдено' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'До каталогу' })).toBeVisible()
  })

  test('the API keeps its JSON 404', async ({ request }) => {
    const res = await request.get(`${BASE}/api/nonexistent`)
    expect(res.status()).toBe(404)
    expect(res.headers()['content-type']).toContain('application/json')
  })

  test('the admin keeps its own 404', async ({ page }) => {
    await signIn(page, 'admin@lms.local', 'password123')
    await page.waitForURL(/\/admin\/collections\/courses$/)
    const res = await page.goto(`${BASE}/admin/collections/nonexistent`)
    expect(res?.status()).toBe(404)
    // Payload's own page, in Ukrainian, without the site's «До каталогу»
    await expect(page.getByText('Нічого не знайдено')).toBeVisible()
    await expect(page.getByRole('link', { name: 'До каталогу' })).toHaveCount(0)
  })
})
