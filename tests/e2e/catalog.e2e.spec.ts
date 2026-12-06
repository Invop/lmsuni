import { test, expect } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config.js'
import { signIn } from '../helpers/login'
import { createStudent, enrollAs, removeStudent, seededCourse } from '../helpers/student'
import { waitForHydration } from './hydration'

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
    await waitForHydration(page)
    const box = page.getByLabel('Пошук за назвою курсу')
    await box.fill('ОСНОВИ')
    await expect(page).toHaveURL(
      (url) => url.searchParams.get('q') === 'ОСНОВИ' && !url.searchParams.has('page'),
    )
    await expect(page.getByText('Знайдено 2 курси за запитом «ОСНОВИ»')).toBeVisible()
    await expect(box).toBeFocused()
    await box.fill('квантова фізика')
    await expect(page.getByText('Нічого не знайдено за запитом «квантова фізика»')).toBeVisible()
    await page.getByRole('link', { name: 'Скинути пошук' }).click()
    await expect(box).toHaveValue('')
    await expect(page.getByRole('link', { name: /Вступ до UX-дизайну/ })).toBeVisible()
  })

  test('search works before hydration: Enter submits a plain GET', async ({ page }) => {
    // With JS fully disabled the streamed content never swaps in over the loading fallback, so
    // block only the app bundles: inline streaming scripts run, React never hydrates the form.
    await page.route('**/_next/static/**/*.js', (route) => route.abort())
    await page.goto(`${BASE}/courses`)
    await page.getByLabel('Пошук за назвою курсу').fill('основи')
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL((url) => url.searchParams.get('q') === 'основи')
    await expect(page.getByRole('link', { name: /Основи JavaScript/ })).toBeVisible()
  })

  test('13 published courses fill two pages of 12', async ({ page }) => {
    await page.goto(`${BASE}/courses`)
    const pages = page.getByRole('navigation', { name: 'Сторінки каталогу' })
    await expect(page.getByRole('link', { name: /Основи JavaScript/ })).toBeVisible()
    await expect(page.getByRole('link', { name: /Публічні виступи та презентації/ })).toHaveCount(0)
    await expect(pages.getByRole('link', { name: 'Сторінка 1' })).toHaveAttribute(
      'aria-current',
      'page',
    )

    await pages.getByRole('link', { name: 'Сторінка 2' }).click()
    await expect(page).toHaveURL((url) => url.searchParams.get('page') === '2')
    await expect(page.getByRole('link', { name: /Публічні виступи та презентації/ })).toBeVisible()
    await expect(page.getByRole('link', { name: /Основи JavaScript/ })).toHaveCount(0)
    await expect(pages.getByRole('link', { name: 'Сторінка 2' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    await expect(pages.getByRole('link', { name: 'Попередня сторінка' })).toBeVisible()
  })

  test('garbage page numbers render the first page; too big ones the last', async ({ page }) => {
    for (const p of ['abc', '-1']) {
      await page.goto(`${BASE}/courses?page=${p}`)
      await expect(page.getByRole('link', { name: /Основи JavaScript/ })).toBeVisible()
    }
    await page.goto(`${BASE}/courses?page=999`)
    await expect(page.getByRole('link', { name: /Публічні виступи та презентації/ })).toBeVisible()
  })
})

test.describe('Catalog (student)', () => {
  test('cards show «Ви записані» at 0 % and the progress after that', async ({ page }) => {
    const payload = await getPayload({ config })
    const student = await createStudent(payload, 'catalog-cards')
    try {
      const js = await seededCourse(payload, 'Основи JavaScript')
      const ux = await seededCourse(payload, 'Вступ до UX-дизайну')
      await enrollAs(payload, student.user.id, ux.id, [])
      await enrollAs(payload, student.user.id, js.id, js.lessonIds.slice(0, 2))
      await signIn(page, student.email, student.password)
      await page.goto(`${BASE}/courses`)
      const uxCard = page.getByRole('link', { name: /Вступ до UX-дизайну/ })
      await expect(uxCard).toContainText('Ви записані')
      const jsCard = page.getByRole('link', { name: /Основи JavaScript/ })
      await expect(jsCard).toContainText(/40\s%/)
      await expect(jsCard).not.toContainText('Ви записані')
      await expect(page.getByRole('link', { name: /Git і командна робота/ })).not.toContainText(
        'Ви записані',
      )
    } finally {
      await removeStudent(payload, student.user.id)
    }
  })
})
