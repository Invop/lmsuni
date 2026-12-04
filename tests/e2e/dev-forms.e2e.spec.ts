import { test, expect } from '@playwright/test'
import { waitForHydration } from './hydration'

const BASE = 'http://localhost:3000'

const SLUGS = [
  'register',
  'login',
  'create-course',
  'course-info',
  'lesson',
  'quiz-editor',
  'quiz-take',
  'catalog-search',
]
const TITLES = [
  'Реєстрація',
  'Вхід',
  'Створення курсу',
  'Інформація курсу',
  'Урок',
  'Тест',
  'Проходження тесту',
  'Пошук у каталозі',
]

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

// Messages the design shows in each form's «Помилки валідації» column.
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
  lesson: [
    'Вкажіть назву уроку',
    'Додайте текст уроку',
    'Вставте посилання на відео',
    'Підтримуються лише посилання YouTube або Vimeo',
  ],
  'quiz-editor': [
    'Прохідний бал має бути від 1 до 100',
    'Введіть текст питання',
    'Введіть текст варіанта',
    'Позначте правильну відповідь',
    'Додайте хоча б одне питання',
  ],
  'quiz-take': ['Оберіть варіант відповіді', 'Без відповіді: 2'],
  'catalog-search': ['Запит задовгий — до 100 символів'],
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
  await waitForHydration(page)
  const column = page.getByRole('region', { name: 'Серверна помилка' })
  await expect(column.getByText('Є незбережені зміни')).toBeVisible()
  await expect(column.getByRole('button', { name: 'Зберегти' })).toBeEnabled()
})

test('register live column reports a taken email', async ({ page }) => {
  await page.goto(`${BASE}/dev/forms/register`)
  await waitForHydration(page)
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

test('lesson live column adds the lesson to the list', async ({ page }) => {
  await page.goto(`${BASE}/dev/forms/lesson`)
  await waitForHydration(page)
  const live = page.getByRole('region', { name: 'Порожня' })
  await live.getByLabel('Назва').fill('Робота з файлами CSV')
  await live.getByLabel('Текст уроку').fill('Модуль csv входить до стандартної бібліотеки Python.')
  await live.getByRole('button', { name: 'Додати урок' }).click()
  await expect(live.getByText('Уроки · 6')).toBeVisible()
  await expect(live.getByText('Новий')).toBeVisible()
  await expect(live.getByRole('status')).toHaveText('Урок додано в кінець списку')
})

test('quiz-take live column grades the attempt', async ({ page }) => {
  await page.goto(`${BASE}/dev/forms/quiz-take`)
  await waitForHydration(page)
  const live = page.getByRole('region', { name: 'Порожня' })
  await live.getByRole('button', { name: 'Завершити тест' }).click()
  await expect(live.getByText('Без відповіді: 5')).toBeVisible()
  for (const [i, option] of ['print()', 'float', '#', '4', 'def'].entries())
    await live
      .getByRole('radiogroup', { name: new RegExp(`^${i + 1}\\.`) })
      .getByText(option, { exact: true })
      .click()
  await live.getByRole('button', { name: 'Завершити тест' }).click()
  await expect(live.getByText('Складено', { exact: true })).toBeVisible()
  await expect(live.getByText('Кращий результат:')).toBeVisible()
})

test('catalog-search live column finds courses case-insensitively', async ({ page }) => {
  await page.goto(`${BASE}/dev/forms/catalog-search`)
  await waitForHydration(page)
  const live = page.getByRole('region', { name: 'Порожня' })
  await live.getByRole('searchbox', { name: 'Пошук за назвою курсу' }).fill('ОСНОВИ')
  await expect(live.getByText('Знайдено 2 курси за запитом «ОСНОВИ»')).toBeVisible()
  await expect(live.locator('mark').first()).toHaveText('Основи')
  await live.getByRole('searchbox', { name: 'Пошук за назвою курсу' }).fill('блокчейн')
  await expect(live.getByText('Нічого не знайдено за запитом «блокчейн»')).toBeVisible()
  await expect(
    live.getByText('Перевірте написання або спробуйте коротший запит — пошук іде за назвою курсу.'),
  ).toBeVisible()
  await live.getByRole('button', { name: 'Скинути пошук' }).click()
  await expect(live.getByRole('searchbox')).toHaveValue('')
})
