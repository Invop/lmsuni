import { test, expect } from '@playwright/test'

test.describe('Frontend', () => {
  test('home redirects to the catalog with the guest header', async ({ page }) => {
    await page.goto('http://localhost:3000')

    await expect(page).toHaveURL(/\/courses$/)
    await expect(page.locator('html')).toHaveAttribute('lang', 'uk')
    await expect(page.getByRole('link', { name: 'Увійти' })).toBeVisible()
  })
})
