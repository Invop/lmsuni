import { test, expect } from '@playwright/test'

const BASE = 'http://localhost:3000'

test.describe('Catalog (seeded DB, guest)', () => {
  test('lists published courses only', async ({ page }) => {
    await page.goto(`${BASE}/courses`)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Каталог курсів')
    await expect(page.getByRole('link', { name: /Основи JavaScript/ })).toBeVisible()
    await expect(page.getByRole('link', { name: /Python для аналізу даних/ })).toHaveCount(0)
  })

  test('upper-case Cyrillic search, URL state and reset', async ({ page }) => {
    await page.goto(`${BASE}/courses`)
    const box = page.getByLabel('Пошук за назвою курсу')
    await box.fill('ОСНОВИ')
    await expect(page).toHaveURL(
      (url) => url.searchParams.get('q') === 'ОСНОВИ' && !url.searchParams.has('page'),
    )
    await expect(page.getByText('Знайдено 1 курс за запитом «ОСНОВИ»')).toBeVisible()
    await expect(box).toBeFocused()
    await box.fill('квантова фізика')
    await expect(page.getByText('Нічого не знайдено за запитом «квантова фізика»')).toBeVisible()
    await page.getByRole('link', { name: 'Скинути пошук' }).click()
    await expect(box).toHaveValue('')
    await expect(page.getByRole('link', { name: /Вступ до UX-дизайну/ })).toBeVisible()
  })

  test('garbage page numbers render the first page', async ({ page }) => {
    for (const p of ['999', 'abc', '-1']) {
      await page.goto(`${BASE}/courses?page=${p}`)
      await expect(page.getByRole('link', { name: /Основи JavaScript/ })).toBeVisible()
    }
  })
})
