import { test, expect, Page } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config.js'
import { login } from '../helpers/login'
import { seedTestUser, cleanupTestUser, testUser } from '../helpers/seedUser'
import { seededCourse } from '../helpers/student'

test.describe('Admin Panel', () => {
  let page: Page

  test.beforeAll(async ({ browser }) => {
    await seedTestUser()

    const context = await browser.newContext()
    page = await context.newPage()

    await login({ page, user: testUser })
  })

  test.afterAll(async () => {
    await cleanupTestUser()
  })

  test('can navigate to dashboard', async () => {
    await page.goto('http://localhost:3000/admin')
    await expect(page).toHaveURL('http://localhost:3000/admin')
    const dashboardArtifact = page.locator('span[title="Головна"]').first()
    await expect(dashboardArtifact).toBeVisible()
  })

  test('can navigate to list view', async () => {
    await page.goto('http://localhost:3000/admin/collections/users')
    await expect(page).toHaveURL('http://localhost:3000/admin/collections/users')
    const listViewArtifact = page.locator('h1', { hasText: 'Користувачі' }).first()
    await expect(listViewArtifact).toBeVisible()
  })

  test('can navigate to edit view', async () => {
    await page.goto('http://localhost:3000/admin/collections/users/create')
    await expect(page).toHaveURL(/\/admin\/collections\/users\/[a-zA-Z0-9-_]+/)
    const editViewArtifact = page.locator('input[name="email"]')
    await expect(editViewArtifact).toBeVisible()
  })

  test("a teacher's admin lists only their own courses and previews on the site", async ({
    browser,
  }) => {
    const context = await browser.newContext()
    const teacherPage = await context.newPage()
    await login({
      page: teacherPage,
      user: { email: 'olena@lms.local', password: 'password123' },
    })

    await teacherPage.goto('http://localhost:3000/admin/collections/courses')
    await expect(teacherPage.getByText('Основи JavaScript').first()).toBeVisible()
    await expect(teacherPage.getByText('Python для аналізу даних').first()).toBeVisible()
    await expect(teacherPage.getByText('Вступ до UX-дизайну')).toHaveCount(0)

    await teacherPage.getByText('Основи JavaScript').first().click()
    const js = await seededCourse(await getPayload({ config }), 'Основи JavaScript')
    const preview = teacherPage.getByRole('link', { name: 'Попередній перегляд' })
    await expect(preview).toBeVisible()
    await expect(preview).toHaveAttribute('href', new RegExp(`/courses/${js.id}$`))
    await expect(teacherPage.getByText('Що таке JavaScript').first()).toBeVisible()
    await context.close()
  })

  test("the course page in the admin lists the owner's students with their progress", async ({
    browser,
  }) => {
    const context = await browser.newContext()
    const teacherPage = await context.newPage()
    await login({
      page: teacherPage,
      user: { email: 'olena@lms.local', password: 'password123' },
    })

    // open the course by id: a click in the list can land before it hydrates and not navigate
    const js = await seededCourse(await getPayload({ config }), 'Основи JavaScript')
    await teacherPage.goto(`http://localhost:3000/admin/collections/courses/${js.id}`)
    // the admin resolves a student's name only once their row is in view; the join tables load
    // after the page, so wait for the row itself before scrolling to it
    const row = teacherPage.locator('#field-students tbody tr').first()
    await row.scrollIntoViewIfNeeded()
    await expect(row).toContainText('Марія Шевченко')
    await expect(row.getByRole('cell', { name: '40', exact: true })).toBeVisible()
    // her best test score
    await expect(row.getByRole('cell', { name: '67', exact: true })).toBeVisible()
    await context.close()
  })

  test('the course page in the admin shows its test', async ({ browser }) => {
    const context = await browser.newContext()
    const teacherPage = await context.newPage()
    await login({
      page: teacherPage,
      user: { email: 'olena@lms.local', password: 'password123' },
    })

    const payload = await getPayload({ config })
    const js = await seededCourse(payload, 'Основи JavaScript')
    const { docs } = await payload.find({
      collection: 'tests',
      where: { course: { equals: js.id } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
    // the seeded test has no title: the join lists it by id, with its passing score of 70
    await teacherPage.goto(`http://localhost:3000/admin/collections/courses/${js.id}`)
    const row = teacherPage.locator('#field-test tbody tr').first()
    await expect(row).toContainText(String(docs[0].id))
    await expect(row.getByRole('cell', { name: '70', exact: true })).toBeVisible()
    await context.close()
  })

  test("a teacher sees a student's account in the admin read-only", async ({ browser }) => {
    const context = await browser.newContext()
    const teacherPage = await context.newPage()
    await login({
      page: teacherPage,
      user: { email: 'olena@lms.local', password: 'password123' },
    })

    // maria studies on olena's course, so olena may open her account, but not change it
    const { docs } = await (
      await getPayload({ config })
    ).find({
      collection: 'users',
      where: { email: { equals: 'maria@lms.local' } },
      limit: 1,
      overrideAccess: true,
    })
    await teacherPage.goto(`http://localhost:3000/admin/collections/users/${docs[0].id}`)
    const name = teacherPage.locator('#field-name')
    await expect(name).toHaveValue('Марія Шевченко')
    await expect(name).toBeDisabled()
    await expect(teacherPage.getByRole('button', { name: 'Зберегти' })).toHaveCount(0)
    await context.close()
  })

  test("the superadmin's admin lists the courses of every teacher, drafts included", async ({
    browser,
  }) => {
    const context = await browser.newContext()
    const adminPage = await context.newPage()
    await login({ page: adminPage, user: { email: 'admin@lms.local', password: 'password123' } })

    // 15 seeded courses: the default page of 10 (newest first) does not reach the first three
    await adminPage.goto('http://localhost:3000/admin/collections/courses?limit=50')
    for (const title of ['Основи JavaScript', 'Вступ до UX-дизайну', 'Python для аналізу даних']) {
      await expect(adminPage.getByText(title).first()).toBeVisible()
    }
    await context.close()
  })
})
