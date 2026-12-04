import { test, expect } from '@playwright/test'

const BASE = 'http://localhost:3000'

// 11b extends both lists with F5–F8.
const SLUGS = ['register', 'login', 'create-course', 'course-info']
const TITLES = ['Реєстрація', 'Вхід', 'Створення курсу', 'Інформація курсу']

test('overview lists the forms', async ({ page }) => {
  await page.goto(`${BASE}/dev/forms`)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Форми платформи')
  for (const title of TITLES)
    await expect(page.getByRole('link', { name: new RegExp(title) }).first()).toBeVisible()
  await page.getByRole('link', { name: /Реєстрація/ }).click()
  await expect(page).toHaveURL(/\/dev\/forms\/register$/)
})

for (const slug of SLUGS) {
  test(`${slug} shows five states and the rules table`, async ({ page }) => {
    await page.goto(`${BASE}/dev/forms/${slug}`)
    for (const label of [
      /^Порожня/,
      'Помилки валідації',
      'Серверна помилка',
      'Надсилання',
      'Успіх',
    ])
      await expect(page.getByRole('region', { name: label })).toBeVisible()
    await expect(page.getByRole('heading', { name: /^Правила валідації/ })).toBeVisible()
  })
}

test('register live column reports a taken email', async ({ page }) => {
  await page.goto(`${BASE}/dev/forms/register`)
  const live = page.getByRole('region', { name: 'Порожня' })
  await live.getByLabel("Ім'я").fill('Олена Коваль')
  await live.getByLabel('Email').fill('taken@example.com')
  await live.getByLabel('Пароль', { exact: true }).fill('olena-2026')
  await live.getByLabel('Повтор пароля').fill('olena-2026')
  await live.getByRole('button', { name: 'Зареєструватися' }).click()
  await expect(live.getByText('Цей email уже зареєстровано.')).toBeVisible()
})

test('unknown form slug is a 404', async ({ page }) => {
  expect((await page.goto(`${BASE}/dev/forms/nope`))?.status()).toBe(404)
})
