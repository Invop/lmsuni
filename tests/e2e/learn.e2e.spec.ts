import { expect, test } from '@playwright/test'
import { getPayload, type Payload } from 'payload'

import config from '../../src/payload.config.js'
import { signIn } from '../helpers/login'
import { createStudent, enrollAs, removeStudent, seededCourse } from '../helpers/student'
import { waitForHydration } from './hydration'

const BASE = 'http://localhost:3000'

test.describe('Enrolment', () => {
  let payload: Payload
  let student: Awaited<ReturnType<typeof createStudent>>
  let ux: Awaited<ReturnType<typeof seededCourse>>

  test.beforeAll(async () => {
    payload = await getPayload({ config })
    student = await createStudent(payload, 'enrol')
    ux = await seededCourse(payload, 'Вступ до UX-дизайну')
  })

  test.afterAll(async () => {
    await removeStudent(payload, student.user.id)
  })

  test('the locked alert shows on the course page', async ({ page }) => {
    await signIn(page, student.email, student.password)
    await page.goto(`${BASE}/courses/${ux.id}?locked=lesson`)
    // Next's route announcer is also role="alert", so filter by text
    await expect(
      page.getByRole('alert').filter({ hasText: 'Запишіться, щоб відкрити урок' }),
    ).toBeVisible()
  })

  test('a lesson link before enrolling lands on the course page with an alert', async ({
    page,
  }) => {
    await signIn(page, student.email, student.password)
    await page.goto(`${BASE}/courses/${ux.id}/lessons/${ux.lessonIds[0]}`)
    await expect(page).toHaveURL(new RegExp(`/courses/${ux.id}\\?locked=lesson$`))
    // Next's route announcer is also role="alert", so filter by text
    await expect(
      page.getByRole('alert').filter({ hasText: 'Запишіться, щоб відкрити урок' }),
    ).toBeVisible()
  })

  test('flow 3: student enrols', async ({ page }) => {
    await signIn(page, student.email, student.password)
    await page.goto(`${BASE}/courses`)
    await page.getByRole('link', { name: /Вступ до UX-дизайну/ }).click()
    await waitForHydration(page)
    await expect(page.getByRole('img', { name: 'Доступно після запису' })).toHaveCount(3)
    await page.getByRole('button', { name: 'Записатися' }).click()
    await expect(page.getByRole('link', { name: 'Продовжити навчання' })).toHaveAttribute(
      'href',
      `/courses/${ux.id}/lessons/${ux.lessonIds[0]}`,
    )
    await expect(page.getByText('Ви записані на курс').first()).toBeVisible()
    await expect(page.getByRole('img', { name: 'Доступно після запису' })).toHaveCount(0)
    await page.reload()
    await expect(page.getByRole('link', { name: 'Продовжити навчання' })).toBeVisible()
  })
})

test.describe('Lessons', () => {
  let payload: Payload
  let student: Awaited<ReturnType<typeof createStudent>>
  let js: Awaited<ReturnType<typeof seededCourse>>
  let ux: Awaited<ReturnType<typeof seededCourse>>

  test.beforeAll(async () => {
    payload = await getPayload({ config })
    student = await createStudent(payload, 'lessons')
    js = await seededCourse(payload, 'Основи JavaScript')
    ux = await seededCourse(payload, 'Вступ до UX-дизайну')
    await enrollAs(payload, student.user.id, js.id, js.lessonIds.slice(0, 2))
  })

  test.afterAll(async () => {
    await removeStudent(payload, student.user.id)
  })

  test('video lesson: mark done, undo, walk to the test', async ({ page }) => {
    await signIn(page, student.email, student.password)
    await page.goto(`${BASE}/courses/${js.id}/lessons/${js.lessonIds[2]}`)
    await waitForHydration(page)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Функції')
    await expect(page.getByText('Урок 3 з 4')).toBeVisible()
    await expect(page.locator('iframe')).toHaveAttribute(
      'src',
      'https://www.youtube-nocookie.com/embed/W6NZfCO5SIk',
    )
    const sidebar = page.getByRole('complementary', { name: 'Навігація курсу' })
    await expect(sidebar).toContainText(/40\s%/)
    const toggle = page.getByRole('button', { name: 'Позначити пройденим' })
    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-pressed', 'true')
    await expect(sidebar).toContainText(/60\s%/)
    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-pressed', 'false')
    await expect(sidebar).toContainText(/40\s%/)
    await page.getByRole('link', { name: 'Наступний' }).click()
    await expect(page).toHaveURL(new RegExp(`/lessons/${js.lessonIds[3]}$`))
    await page.getByRole('link', { name: 'Наступний' }).click()
    await expect(page).toHaveURL(new RegExp(`/courses/${js.id}/test$`))
  })

  test('text lesson renders rich text; the first lesson has no previous', async ({ page }) => {
    await signIn(page, student.email, student.password)
    await page.goto(`${BASE}/courses/${js.id}/lessons/${js.lessonIds[0]}`)
    await expect(page.locator('.prose')).toContainText(
      'JavaScript — мова, яка оживляє вебсторінки.',
    )
    await expect(page.getByRole('button', { name: 'Попередній' })).toBeDisabled()
  })

  test('a lesson of another course is a 404', async ({ page }) => {
    await signIn(page, student.email, student.password)
    const res = await page.goto(`${BASE}/courses/${js.id}/lessons/${ux.lessonIds[0]}`)
    expect(res?.status()).toBe(404)
  })
})
