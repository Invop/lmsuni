import { expect, test } from '@playwright/test'
import { getPayload, type Payload } from 'payload'

import config from '../../src/payload.config.js'
import { signIn } from '../helpers/login'
import { createStudent, removeStudent, seededCourse } from '../helpers/student'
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
