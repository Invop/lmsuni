import { expect, test, type Page } from '@playwright/test'
import { getPayload, type Payload } from 'payload'

import config from '../../src/payload.config.js'
import { signIn, signInTeacher } from '../helpers/login'
import { createStudent, enrollAs, removeStudent, seededCourse } from '../helpers/student'
import { createCourseFor, createTeacher, removeTeacher } from '../helpers/teacher'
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
    await expect(
      page.locator('[data-sonner-toast]').filter({ hasText: 'Ви записані на курс' }),
    ).toBeVisible()
    await expect(page.getByRole('img', { name: 'Доступно після запису' })).toHaveCount(0)
    await page.reload()
    await expect(page.getByRole('link', { name: 'Продовжити навчання' })).toBeVisible()
  })
})

test.describe('Enrolment edge cases', () => {
  let payload: Payload
  let student: Awaited<ReturnType<typeof createStudent>>
  let ux: Awaited<ReturnType<typeof seededCourse>>

  test.beforeAll(async () => {
    payload = await getPayload({ config })
    student = await createStudent(payload, 'enrol-edge')
    ux = await seededCourse(payload, 'Вступ до UX-дизайну')
  })

  test.afterAll(async () => {
    await removeStudent(payload, student.user.id)
  })

  test('«Записатися» from a stale second tab does not enrol twice', async ({ page, context }) => {
    await signIn(page, student.email, student.password)
    await page.goto(`${BASE}/courses/${ux.id}`)
    await waitForHydration(page)
    const stale = await context.newPage()
    await stale.goto(`${BASE}/courses/${ux.id}`)
    await waitForHydration(stale)

    await page.getByRole('button', { name: 'Записатися' }).click()
    await expect(page.getByRole('link', { name: 'Продовжити навчання' })).toBeVisible()
    await stale.getByRole('button', { name: 'Записатися' }).click()
    await expect(stale.getByRole('link', { name: 'Продовжити навчання' })).toBeVisible()
    await expect(stale.getByText('Не вдалося записатися. Спробуйте ще раз.')).toHaveCount(0)
    await expect(stale.getByRole('button', { name: 'Записатися' })).toHaveCount(0)
    const { totalDocs } = await payload.count({
      collection: 'enrollments',
      where: { user: { equals: student.user.id }, course: { equals: ux.id } },
      overrideAccess: true,
    })
    expect(totalDocs).toBe(1)
  })

  test("a draft course is a 404 for a student, like an address that doesn't exist", async ({
    page,
  }) => {
    const draft = await seededCourse(payload, 'React для практиків')
    await signIn(page, student.email, student.password)
    const res = await page.goto(`${BASE}/courses/${draft.id}`)
    expect(res?.status()).toBe(404)
    await expect(page.getByRole('heading', { name: 'Сторінку не знайдено' })).toBeVisible()
    await expect(
      page.getByText('Можливо, курс ще не опубліковано або адреса неправильна.'),
    ).toBeVisible()
    await expect(page.getByRole('link', { name: 'До каталогу' })).toBeVisible()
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
    // The sidebar's background and border run the full height of the content area.
    const sidebar = await page.getByRole('complementary', { name: 'Навігація курсу' }).boundingBox()
    const main = await page.getByRole('main').boundingBox()
    expect(main?.height).toBeGreaterThan(0)
    expect(sidebar?.height).toBe(main?.height)
  })

  test('the sidebar stays in a window narrower than 1024 px', async ({ page }) => {
    await page.setViewportSize({ width: 1000, height: 800 })
    await signIn(page, student.email, student.password)
    await page.goto(`${BASE}/courses/${js.id}/lessons/${js.lessonIds[0]}`)
    await expect(page.getByRole('complementary', { name: 'Навігація курсу' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'До курсу' })).toHaveCount(1)
  })

  test('a lesson of another course is a 404', async ({ page }) => {
    await signIn(page, student.email, student.password)
    const res = await page.goto(`${BASE}/courses/${js.id}/lessons/${ux.lessonIds[0]}`)
    expect(res?.status()).toBe(404)
  })
})

test.describe('Without JavaScript', () => {
  let payload: Payload
  let student: Awaited<ReturnType<typeof createStudent>>
  let ux: Awaited<ReturnType<typeof seededCourse>>

  test.beforeAll(async () => {
    payload = await getPayload({ config })
    student = await createStudent(payload, 'nojs')
    ux = await seededCourse(payload, 'Вступ до UX-дизайну')
  })

  test.afterAll(async () => {
    await removeStudent(payload, student.user.id)
  })

  test('enrol and mark a lesson done with plain form posts', async ({ browser }) => {
    const signedIn = await browser.newContext()
    await signIn(await signedIn.newPage(), student.email, student.password)
    const storageState = await signedIn.storageState()
    await signedIn.close()

    const context = await browser.newContext({ javaScriptEnabled: false, storageState })
    const page = await context.newPage()
    await page.goto(`${BASE}/courses/${ux.id}`)
    await expect(page.getByRole('link', { name: 'Продовжити навчання' })).toHaveCount(0)
    await page.getByRole('button', { name: 'Записатися' }).click()
    await expect(page.getByRole('link', { name: 'Продовжити навчання' })).toBeVisible()

    await page.goto(`${BASE}/courses/${ux.id}/lessons/${ux.lessonIds[0]}`)
    const toggle = page.getByRole('button', { name: 'Позначити пройденим' })
    await expect(toggle).toHaveAttribute('aria-pressed', 'false')
    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-pressed', 'true')
    await context.close()
  })
})

test.describe('Test', () => {
  let payload: Payload
  let student: Awaited<ReturnType<typeof createStudent>>
  let js: Awaited<ReturnType<typeof seededCourse>>
  let ux: Awaited<ReturnType<typeof seededCourse>>

  test.beforeAll(async () => {
    payload = await getPayload({ config })
    student = await createStudent(payload, 'test')
    js = await seededCourse(payload, 'Основи JavaScript')
    ux = await seededCourse(payload, 'Вступ до UX-дизайну')
    await enrollAs(payload, student.user.id, js.id, [])
  })

  test.afterAll(async () => {
    await removeStudent(payload, student.user.id)
  })

  const pick = async (page: Page, names: string[]) => {
    for (const name of names) await page.getByRole('radio', { name }).check()
  }

  test('first attempt, missing answers, failed then passed', async ({ page }) => {
    await signIn(page, student.email, student.password)
    await page.goto(`${BASE}/courses/${js.id}/test`)
    await waitForHydration(page)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Підсумковий тест')
    await expect(page.getByText(/3 питання · прохідний бал 70\s%/)).toBeVisible()
    await expect(page.getByText('Спроб ще не було')).toBeVisible()
    expect(await page.content()).not.toContain('isCorrect')
    await page.getByRole('button', { name: 'Завершити тест' }).click()
    await expect(page.getByText('Без відповіді: 3')).toBeVisible()
    await pick(page, ['const', '"string"', 'У базі даних'])
    await page.getByRole('button', { name: 'Завершити тест' }).click()
    // result number; TestIntro and the card repeat it as the best result
    await expect(page.getByText(/^67\s%$/).first()).toBeVisible()
    await expect(page.getByText('Не складено').first()).toBeVisible()
    await page.getByRole('button', { name: 'Пройти ще раз' }).click()
    await pick(page, ['const', '"string"', 'У браузері'])
    await page.getByRole('button', { name: 'Завершити тест' }).click()
    await expect(page.getByText('Складено', { exact: true }).first()).toBeVisible()
    await expect(page.getByRole('complementary', { name: 'Навігація курсу' })).toContainText(
      /20\s%/,
    )
    await page.reload()
    await expect(page.getByText(/Кращий результат:\s*100\s%/)).toBeVisible()
  })

  test('a worse attempt after a pass keeps the best result', async ({ browser }) => {
    const other = await createStudent(payload, 'best-score')
    try {
      await enrollAs(payload, other.user.id, js.id, [])
      const context = await browser.newContext()
      const page = await context.newPage()
      await signIn(page, other.email, other.password)
      await page.goto(`${BASE}/courses/${js.id}/test`)
      await waitForHydration(page)
      await pick(page, ['const', '"string"', 'У браузері'])
      await page.getByRole('button', { name: 'Завершити тест' }).click()
      await expect(page.getByText('Складено', { exact: true }).first()).toBeVisible()
      await page.getByRole('button', { name: 'Пройти ще раз' }).click()
      await pick(page, ['let', '"number"', 'У базі даних'])
      await page.getByRole('button', { name: 'Завершити тест' }).click()
      // the best attempt counts: 0 % now, yet the course test stays passed at 100 %
      const card = page.getByRole('main')
      await expect(card.getByText(/^0\s%$/)).toBeVisible()
      await expect(card.getByText(/^Кращий результат:\s*100\s%$/)).toHaveCount(2)
      await expect(card.getByText('Не складено')).toHaveCount(0)
      await page.reload()
      await expect(page.getByText(/Кращий результат:\s*100\s%/)).toBeVisible()
      await context.close()
    } finally {
      await removeStudent(payload, other.user.id)
    }
  })

  test('a guest is sent to the course page with an alert', async ({ page }) => {
    await page.goto(`${BASE}/courses/${js.id}/test`)
    await expect(page).toHaveURL(new RegExp(`/courses/${js.id}\\?locked=test$`))
    await expect(
      page.getByRole('alert').filter({ hasText: 'Запишіться, щоб пройти тест' }),
    ).toBeVisible()
  })

  test('a course without a test has no test page', async ({ page }) => {
    await signIn(page, student.email, student.password)
    expect((await page.goto(`${BASE}/courses/${ux.id}/test`))?.status()).toBe(404)
  })
})

test.describe('Flow 4', () => {
  let payload: Payload
  let student: Awaited<ReturnType<typeof createStudent>>
  let js: Awaited<ReturnType<typeof seededCourse>>

  test.beforeAll(async () => {
    payload = await getPayload({ config })
    student = await createStudent(payload, 'flow4')
    js = await seededCourse(payload, 'Основи JavaScript')
    await enrollAs(payload, student.user.id, js.id, js.lessonIds.slice(0, 2))
  })

  test.afterAll(async () => {
    await removeStudent(payload, student.user.id)
  })

  test('dashboard → lesson 3 → done → lesson 4 → test → passed → course', async ({ page }) => {
    await signIn(page, student.email, student.password)
    await page.getByRole('link', { name: /Основи JavaScript/ }).click()
    await expect(page).toHaveURL(new RegExp(`/courses/${js.id}/lessons/${js.lessonIds[2]}$`))
    await waitForHydration(page)
    const toggle = page.getByRole('button', { name: 'Позначити пройденим' })
    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-pressed', 'true')
    await page.getByRole('link', { name: 'Наступний' }).click()
    await expect(page).toHaveURL(new RegExp(`/lessons/${js.lessonIds[3]}$`))
    await page
      .getByRole('navigation', { name: 'Уроки курсу' })
      .getByRole('link', { name: /Тест/ })
      .click()
    await waitForHydration(page)
    for (const name of ['const', '"string"', 'У браузері']) {
      await page.getByRole('radio', { name }).check()
    }
    await page.getByRole('button', { name: 'Завершити тест' }).click()
    await expect(page.getByText('Складено', { exact: true }).first()).toBeVisible()
    await page.getByRole('main').getByRole('link', { name: 'До курсу' }).click()
    await expect(page).toHaveURL(new RegExp(`/courses/${js.id}$`))
    await expect(page.getByRole('complementary')).toContainText(/80\s%/)
    await expect(page.getByRole('link', { name: 'Продовжити навчання' })).toHaveAttribute(
      'href',
      `/courses/${js.id}/lessons/${js.lessonIds[3]}`,
    )
  })
})

test.describe('Owner preview', () => {
  let js: Awaited<ReturnType<typeof seededCourse>>

  test.beforeAll(async () => {
    js = await seededCourse(await getPayload({ config }), 'Основи JavaScript')
  })

  test('the owner opens a lesson and the test read-only', async ({ page }) => {
    await signInTeacher(page, 'olena@lms.local', 'password123')
    await page.goto(`${BASE}/courses/${js.id}`)
    await page.getByRole('link', { name: 'Що таке JavaScript' }).first().click()
    await expect(page).toHaveURL(new RegExp(`/courses/${js.id}/lessons/${js.lessonIds[0]}$`))
    await expect(page.getByRole('button', { name: 'Позначити пройденим' })).toHaveCount(0)
    await expect(
      page.getByText('Це перегляд уроку. Позначки й прогрес бачать лише студенти.'),
    ).toBeVisible()
    await page.getByRole('link', { name: 'Наступний' }).click()
    await expect(page).toHaveURL(new RegExp(`/courses/${js.id}/lessons/${js.lessonIds[1]}$`))

    await page.goto(`${BASE}/courses/${js.id}/test`)
    await expect(
      page.getByText('Яким ключовим словом оголошують змінну, значення якої не змінюватиметься?'),
    ).toBeVisible()
    await expect(page.getByRole('button', { name: 'Завершити тест' })).toHaveCount(0)
    await expect(
      page.getByText('Це перегляд тесту. Викладач не проходить власний тест.'),
    ).toBeVisible()
  })
})

test.describe('Superadmin preview', () => {
  let payload: Payload
  let teacher: Awaited<ReturnType<typeof createTeacher>>
  let draft: Awaited<ReturnType<typeof createCourseFor>>

  test.beforeAll(async () => {
    payload = await getPayload({ config })
    teacher = await createTeacher(payload, 'sa-preview')
    draft = await createCourseFor(payload, teacher.user.id, {
      title: 'Чернетка для суперадміна',
      lessons: ['Перший урок'],
      test: true,
    })
  })

  test.afterAll(async () => {
    await removeTeacher(payload, teacher.user.id)
  })

  test("the superadmin previews another teacher's draft, its lesson and test", async ({ page }) => {
    await signInTeacher(page, 'admin@lms.local', 'password123')
    await page.goto(`${BASE}/courses/${draft.id}`)
    await expect(page.getByText('Ви переглядаєте курс як суперадмін.')).toBeVisible()
    await expect(page.getByText('Тестовий Викладач').first()).toBeVisible()

    await page.goto(`${BASE}/courses/${draft.id}/lessons/${draft.lessonIds[0]}`)
    await expect(page).toHaveURL(new RegExp(`/courses/${draft.id}/lessons/${draft.lessonIds[0]}$`))
    await expect(
      page.getByText('Це перегляд уроку. Позначки й прогрес бачать лише студенти.'),
    ).toBeVisible()
    await expect(page.getByRole('button', { name: 'Позначити пройденим' })).toHaveCount(0)

    await page.goto(`${BASE}/courses/${draft.id}/test`)
    await expect(page.getByText('Це перегляд тесту. Суперадмін не проходить тести.')).toBeVisible()
  })
})
