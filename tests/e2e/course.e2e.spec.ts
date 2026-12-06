import { test, expect } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config.js'
import { signInTeacher } from '../helpers/login'
import { seededCourse } from '../helpers/student'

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
      await expect(page).toHaveTitle('Сторінку не знайдено · LMS')
      await expect(page.getByRole('link', { name: 'До каталогу' })).toHaveAttribute(
        'href',
        '/courses',
      )
    })
  }
})

test.describe('Another teacher (seeded andrii, read-only)', () => {
  test('cannot enrol and is sent back from a lesson without an alert', async ({ page }) => {
    const js = await seededCourse(await getPayload({ config }), 'Основи JavaScript')
    await signInTeacher(page, 'andrii@lms.local', 'password123')
    await page.goto(`${BASE}/courses/${js.id}`)
    await expect(page.getByText('Викладачі не записуються на курси.')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Записатися' })).toHaveCount(0)
    await expect(page.getByRole('img', { name: 'Доступно після запису' })).toHaveCount(5)

    await page.goto(`${BASE}/courses/${js.id}/lessons/${js.lessonIds[0]}`)
    await expect(page).toHaveURL(new RegExp(`/courses/${js.id}$`))
    await expect(
      page.getByRole('alert').filter({ hasText: 'Запишіться, щоб відкрити урок' }),
    ).toHaveCount(0)
  })
})
