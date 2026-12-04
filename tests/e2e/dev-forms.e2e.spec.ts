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

// Messages the design shows in each form's «Помилки валідації» column. 11b extends this for F5–F8.
const VALIDATION_MESSAGES: Record<string, string[]> = {
  register: [
    "Ім'я має містити від 2 до 60 символів",
    'Введіть коректний email, наприклад name@example.com',
    'Пароль має містити щонайменше 8 символів',
    'Паролі не збігаються',
  ],
  login: ['Вкажіть email', 'Вкажіть пароль'],
  'create-course': [
    'Вкажіть назву курсу',
    'Опис має містити не більше 2000 символів',
    'Назва має містити від 3 до 120 символів',
  ],
  'course-info': [
    'Вкажіть назву курсу',
    'Опис має містити не більше 2000 символів',
    'Назва має містити від 3 до 120 символів',
  ],
}

for (const [slug, messages] of Object.entries(VALIDATION_MESSAGES)) {
  test(`${slug} validation column shows every rule's message`, async ({ page }) => {
    await page.goto(`${BASE}/dev/forms/${slug}`)
    const column = page.getByRole('region', { name: 'Помилки валідації' })
    for (const message of messages) await expect(column.getByText(message).first()).toBeVisible()
  })
}

test('course-info server column keeps the form dirty', async ({ page }) => {
  await page.goto(`${BASE}/dev/forms/course-info`)
  const column = page.getByRole('region', { name: 'Серверна помилка' })
  await expect(column.getByText('Є незбережені зміни')).toBeVisible()
  await expect(column.getByRole('button', { name: 'Зберегти' })).toBeEnabled()
})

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
