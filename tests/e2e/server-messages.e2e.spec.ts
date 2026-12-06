import { expect, test } from '@playwright/test'
import { getPayload, type Payload } from 'payload'

import config from '../../src/payload.config.js'
import { createStudent, removeStudent, seededCourse } from '../helpers/student'
import { waitForHydration } from './hydration'

const BASE = 'http://localhost:3000'

type ErrorBody = {
  errors: {
    name?: string
    message: string
    data?: { errors: { path: string; message: string }[] }
  }[]
}

// Payload answers some REST errors in English (a ValidationError built without `t`, the masked
// text of internal errors); the admin shows that message in a toast, so it must be Ukrainian.
test.describe('Server messages reach the UI in Ukrainian', () => {
  let payload: Payload

  test.beforeAll(async () => {
    payload = await getPayload({ config })
  })

  test('registering a taken email', async ({ request }) => {
    const res = await request.post(`${BASE}/api/users`, {
      data: { name: 'Марія Шевченко', email: 'maria@lms.local', password: 'password123' },
    })
    expect(res.status()).toBe(400)
    const [error] = ((await res.json()) as ErrorBody).errors
    expect(error.message).toBe('Наступне поле невірне: Email')
    expect(error.data?.errors).toEqual([
      expect.objectContaining({
        path: 'email',
        message: 'Користувач із вказаною електронною поштою вже зареєстрований.',
      }),
    ])
  })

  test("publishing a course without lessons (the courses' own hook)", async ({ request }) => {
    const draft = await seededCourse(payload, 'Python для аналізу даних')
    const login = await request.post(`${BASE}/api/users/login`, {
      data: { email: 'olena@lms.local', password: 'password123' },
    })
    expect(login.ok()).toBe(true)
    const { token } = (await login.json()) as { token: string }
    const res = await request.patch(`${BASE}/api/courses/${draft.id}`, {
      headers: { Authorization: `JWT ${token}` },
      data: { status: 'published' },
    })
    expect(res.status()).toBe(400)
    const [error] = ((await res.json()) as ErrorBody).errors
    expect(error.message).toBe('Наступне поле невірне: Статус')
    expect(error.data?.errors[0]).toMatchObject({
      path: 'status',
      message: 'Додайте хоча б один урок',
    })
  })

  test('a second test for a course names the course field, not its SQLite column', async ({
    request,
  }) => {
    const js = await seededCourse(payload, 'Основи JavaScript')
    const login = await request.post(`${BASE}/api/users/login`, {
      data: { email: 'olena@lms.local', password: 'password123' },
    })
    const { token } = (await login.json()) as { token: string }
    const res = await request.post(`${BASE}/api/tests`, {
      headers: { Authorization: `JWT ${token}` },
      data: {
        course: js.id,
        passingScore: 60,
        questions: [
          { text: 'Ще одне?', options: [{ text: 'Так', isCorrect: true }, { text: 'Ні' }] },
        ],
      },
    })
    expect(res.status()).toBe(400)
    const [error] = ((await res.json()) as ErrorBody).errors
    expect(error.message).toBe('Наступне поле невірне: Курс')
    expect(error.data?.errors[0]).toMatchObject({
      path: 'course',
      message: 'Значення має бути унікальним.',
    })
  })

  test('wrong credentials, then a locked account on the login page', async ({ request, page }) => {
    const student = await createStudent(payload, 'locked')
    try {
      // Payload locks an account after five failed attempts.
      for (let attempt = 1; attempt <= 5; attempt++) {
        const res = await request.post(`${BASE}/api/users/login`, {
          data: { email: student.email, password: 'wrong-password' },
        })
        expect(res.status()).toBe(401)
        expect(((await res.json()) as ErrorBody).errors[0].message).toBe(
          'Вказана адреса електронної пошти або пароль є невірними',
        )
      }

      await page.goto(`${BASE}/login`)
      await waitForHydration(page)
      await page.getByLabel('Email').fill(student.email)
      await page.getByLabel('Пароль').fill(student.password)
      await page.getByRole('button', { name: 'Увійти' }).click()
      // Next's route announcer is also role="alert", so filter by text
      const alert = page.getByRole('alert').filter({ hasText: 'Забагато невдалих спроб входу' })
      await expect(alert).toBeVisible()
      await expect(alert).toContainText('Вхід тимчасово заблоковано. Спробуйте пізніше.')
      await expect(page).toHaveURL(/\/login$/)
    } finally {
      await removeStudent(payload, student.user.id)
    }
  })
})
