import { expect, test, type Browser, type Page } from '@playwright/test'
import { getPayload, type Payload } from 'payload'

import config from '../../src/payload.config.js'
import { login } from '../helpers/login'
import { seededCourse } from '../helpers/student'
import { createCourseFor, createTeacher, removeTeacher } from '../helpers/teacher'

const BASE = 'http://localhost:3000'

const save = (page: Page) => page.locator('#action-save').click()
const toast = (page: Page, text: string) =>
  page.locator('.payload-toast-item').filter({ hasText: text })
const fieldError = (page: Page, text: string) =>
  page.locator('.field-error').filter({ hasText: text })

async function pickOption(page: Page, field: string, option: string) {
  await page.locator(`#field-${field} .rs__control`).click()
  await page.locator('.rs__option', { hasText: option }).click()
}

/** What a guest finds in the catalog by the course title. */
async function guestCatalogCards(browser: Browser, title: string): Promise<number> {
  const context = await browser.newContext()
  const page = await context.newPage()
  await page.goto(`${BASE}/courses?q=${encodeURIComponent(title)}`)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Каталог курсів')
  const cards = await page.getByRole('link', { name: new RegExp(title) }).count()
  await context.close()
  return cards
}

async function guestStatus(browser: Browser, path: string): Promise<number | undefined> {
  const context = await browser.newContext()
  const res = await (await context.newPage()).goto(`${BASE}${path}`)
  await context.close()
  return res?.status()
}

// The teacher's side lives in the Payload admin: US-02…US-05, the teacher's US-11 and US-12.
test.describe('Teacher in the admin', () => {
  let payload: Payload
  let teacher: Awaited<ReturnType<typeof createTeacher>>

  test.beforeAll(async () => {
    payload = await getPayload({ config })
    teacher = await createTeacher(payload, 'admin-us')
  })

  test.afterAll(async () => {
    await removeTeacher(payload, teacher.user.id)
  })

  test.beforeEach(async ({ page }) => {
    await login({ page, user: { email: teacher.email, password: teacher.password } })
  })

  test('a new teacher has an empty course list and creates a draft course', async ({
    page,
    browser,
  }) => {
    await page.goto(`${BASE}/admin/collections/courses`)
    await expect(page.getByText('Результатів не знайдено.')).toBeVisible()
    await expect(page.getByText('Створити новий Курс')).toBeVisible()

    await page.goto(`${BASE}/admin/collections/courses/create`)
    await save(page)
    await expect(fieldError(page, 'Вкажіть назву курсу')).toBeVisible()
    await page.locator('#field-title').fill('Алгоритми та структури даних')
    await save(page)
    await expect(page).toHaveURL(/\/admin\/collections\/courses\/\d+$/)
    await expect(toast(page, 'Курс успішно створено.')).toBeVisible()
    await expect(page.locator('#field-status')).toContainText('Чернетка')
    await expect(page.locator('#field-owner')).toContainText('Тестовий Викладач')

    await page.goto(`${BASE}/admin/collections/courses`)
    await expect(
      page.locator('table tbody tr').filter({ hasText: 'Алгоритми та структури даних' }),
    ).toContainText('Чернетка')
    expect(await guestCatalogCards(browser, 'Алгоритми та структури даних')).toBe(0)
  })

  test('text and video lessons are added, edited and deleted', async ({ page }) => {
    const course = await createCourseFor(payload, teacher.user.id, {
      title: 'Курс для уроків',
      lessons: [],
    })

    await page.goto(`${BASE}/admin/collections/lessons/create`)
    await pickOption(page, 'course', 'Курс для уроків')
    await page.locator('#field-title').fill('Що таке алгоритм')
    await save(page)
    await expect(fieldError(page, 'Додайте текст уроку')).toBeVisible()
    await page.locator('[contenteditable="true"]').first().click()
    await page.keyboard.type('Алгоритм — це послідовність кроків.')
    await save(page)
    await expect(page).toHaveURL(/\/admin\/collections\/lessons\/\d+$/)
    await expect(toast(page, 'Урок успішно створено.')).toBeVisible()
    const textLessonUrl = page.url()

    await page.goto(`${BASE}/admin/collections/lessons/create`)
    await pickOption(page, 'course', 'Курс для уроків')
    await page.locator('#field-title').fill('Сортування')
    await page.getByText('Відео', { exact: true }).click()
    await page.locator('#field-videoUrl').fill('https://example.com/video')
    await save(page)
    await expect(fieldError(page, 'Потрібне посилання YouTube або Vimeo')).toBeVisible()
    await page.locator('#field-videoUrl').fill('https://www.youtube.com/watch?v=kPRA0W1kECg')
    await save(page)
    await expect(page).toHaveURL(/\/admin\/collections\/lessons\/\d+$/)

    // edit
    await page.locator('#field-title').fill('Сортування бульбашкою')
    await save(page)
    await expect(toast(page, 'Успішно відредаговано.')).toBeVisible()
    await page.goto(`${BASE}/admin/collections/courses/${course.id}`)
    await expect(page.locator('#field-lessons tbody tr')).toHaveText([
      /Що таке алгоритм/,
      /Сортування бульбашкою/,
    ])

    // delete
    await page.goto(textLessonUrl)
    await page.locator('.doc-controls__popup .popup-button').click()
    await page.getByRole('button', { name: 'Видалити' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Підтвердити' }).click()
    await expect(page).toHaveURL(/\/admin\/collections\/lessons(\?.*)?$/)
    await page.goto(`${BASE}/admin/collections/courses/${course.id}`)
    await expect(page.locator('#field-lessons tbody tr')).toHaveText([/Сортування бульбашкою/])
  })

  test('the last lesson of a published course cannot be deleted', async ({ page }) => {
    const course = await createCourseFor(payload, teacher.user.id, {
      title: 'Опублікований курс з одним уроком',
      lessons: ['Єдиний урок'],
      publish: true,
    })
    await page.goto(`${BASE}/admin/collections/lessons/${course.lessonIds[0]}`)
    await page.locator('.doc-controls__popup .popup-button').click()
    await page.getByRole('button', { name: 'Видалити' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Підтвердити' }).click()
    await expect(
      toast(page, 'Це останній урок опублікованого курсу. Спершу зніміть курс з публікації.'),
    ).toBeVisible()
    const { totalDocs } = await payload.count({
      collection: 'lessons',
      where: { course: { equals: course.id } },
      overrideAccess: true,
    })
    expect(totalDocs).toBe(1)
  })

  test('a test needs one correct option per question, and a course has one test', async ({
    page,
  }) => {
    await createCourseFor(payload, teacher.user.id, { title: 'Курс для тесту', lessons: ['Вступ'] })

    await page.goto(`${BASE}/admin/collections/tests/create`)
    await pickOption(page, 'course', 'Курс для тесту')
    await expect(page.locator('#field-passingScore')).toHaveValue('60')
    await page.getByRole('button', { name: 'Додати Питання' }).click()
    await page.locator('#field-questions__0__text').fill('Що таке алгоритм?')
    await page.getByRole('button', { name: 'Додати Варіант' }).click()
    await page.getByRole('button', { name: 'Додати Варіант' }).click()
    await page.locator('#field-questions__0__options__0__text').fill('Послідовність кроків')
    await page.locator('#field-questions__0__options__1__text').fill('Мова програмування')
    await save(page)
    await expect(page.getByText('Позначте правильну відповідь').first()).toBeVisible()
    await page.locator('#field-questions__0__options__0__isCorrect').check()
    await save(page)
    await expect(page).toHaveURL(/\/admin\/collections\/tests\/\d+$/)
    await expect(toast(page, 'Тест успішно створено.')).toBeVisible()

    // a second test for the same course is refused
    await page.goto(`${BASE}/admin/collections/tests/create`)
    await pickOption(page, 'course', 'Курс для тесту')
    await page.getByRole('button', { name: 'Додати Питання' }).click()
    await page.locator('#field-questions__0__text').fill('Ще одне питання?')
    await page.getByRole('button', { name: 'Додати Варіант' }).click()
    await page.getByRole('button', { name: 'Додати Варіант' }).click()
    await page.locator('#field-questions__0__options__0__text').fill('Так')
    await page.locator('#field-questions__0__options__1__text').fill('Ні')
    await page.locator('#field-questions__0__options__0__isCorrect').check()
    await save(page)
    await expect(fieldError(page, 'Значення має бути унікальним')).toBeVisible()
    await expect(page).toHaveURL(/\/admin\/collections\/tests\/create$/)
  })

  test('publishing needs a lesson; a published course is in the catalog until unpublished', async ({
    page,
    browser,
  }) => {
    const empty = await createCourseFor(payload, teacher.user.id, {
      title: 'Курс без уроків',
      lessons: [],
    })
    await page.goto(`${BASE}/admin/collections/courses/${empty.id}`)
    await pickOption(page, 'status', 'Опубліковано')
    await save(page)
    await expect(fieldError(page, 'Додайте хоча б один урок')).toBeVisible()
    await expect(toast(page, 'Наступне поле невірне: Статус')).toBeVisible()
    expect((await payload.findByID({ collection: 'courses', id: empty.id })).status).toBe('draft')

    const course = await createCourseFor(payload, teacher.user.id, {
      title: 'Жадібні алгоритми',
      lessons: ['Перший урок'],
    })
    await page.goto(`${BASE}/admin/collections/courses/${course.id}`)
    await pickOption(page, 'status', 'Опубліковано')
    await save(page)
    await expect(toast(page, 'Успішно відредаговано.')).toBeVisible()
    expect(await guestCatalogCards(browser, 'Жадібні алгоритми')).toBe(1)
    expect(await guestStatus(browser, `/courses/${course.id}`)).toBe(200)

    await page.reload()
    await pickOption(page, 'status', 'Чернетка')
    await save(page)
    await expect(toast(page, 'Успішно відредаговано.')).toBeVisible()
    expect(await guestCatalogCards(browser, 'Жадібні алгоритми')).toBe(0)
    expect(await guestStatus(browser, `/courses/${course.id}`)).toBe(404)
  })

  test('a course nobody enrolled in has an empty students table', async ({ page }) => {
    const course = await createCourseFor(payload, teacher.user.id, {
      title: 'Курс без студентів',
      lessons: ['Перший урок'],
      publish: true,
    })
    await page.goto(`${BASE}/admin/collections/courses/${course.id}`)
    const students = page.locator('#field-students')
    await students.scrollIntoViewIfNeeded()
    await expect(students).toContainText('Результатів не знайдено.')
    await expect(students.locator('tbody tr')).toHaveCount(0)
  })
})

test.describe("Another teacher's students", () => {
  test("a teacher does not see a colleague's students", async ({ page }) => {
    const js = await seededCourse(await getPayload({ config }), 'Основи JavaScript')
    await login({ page, user: { email: 'andrii@lms.local', password: 'password123' } })

    // a published course of a colleague opens read-only, without its students
    await page.goto(`${BASE}/admin/collections/courses/${js.id}`)
    await expect(page.locator('#field-title')).toHaveValue('Основи JavaScript')
    await expect(page.locator('#field-students')).toHaveCount(0)
    await expect(page.getByText('Марія Шевченко')).toHaveCount(0)

    // andrii's enrolments: taras on his UX course, not maria on olena's JS course
    await page.goto(`${BASE}/admin/collections/enrollments`)
    const rows = page.locator('table tbody tr')
    await expect(rows).toHaveCount(1)
    await expect(rows).toContainText('Тарас')
    await expect(rows).not.toContainText('Марія')
  })
})
