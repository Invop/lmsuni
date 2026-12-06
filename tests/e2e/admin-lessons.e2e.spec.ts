import { expect, test } from '@playwright/test'
import { getPayload, type Payload } from 'payload'

import config from '../../src/payload.config.js'
import { login, signIn } from '../helpers/login'
import { createCourseFor, createTeacher, removeTeacher } from '../helpers/teacher'

const BASE = 'http://localhost:3000'

test.describe('Lesson order in the admin', () => {
  let payload: Payload
  let teacher: Awaited<ReturnType<typeof createTeacher>>
  let course: Awaited<ReturnType<typeof createCourseFor>>

  test.beforeAll(async () => {
    payload = await getPayload({ config })
    teacher = await createTeacher(payload, 'drag')
    course = await createCourseFor(payload, teacher.user.id, {
      title: 'Курс для перетягування уроків',
      lessons: ['Перший', 'Другий', 'Третій'],
    })
  })

  test.afterAll(async () => {
    await removeTeacher(payload, teacher.user.id)
  })

  test('a lesson dragged on the course page moves on the site too', async ({ page, browser }) => {
    await login({ page, user: { email: teacher.email, password: teacher.password } })
    await page.goto(`${BASE}/admin/collections/courses/${course.id}`)

    // No admin copy in the selectors: the join field's id, lesson titles and the drag handle.
    const rows = page.locator('#field-lessons tbody tr')
    await expect(rows).toHaveText([/Перший/, /Другий/, /Третій/])

    const handle = rows.filter({ hasText: 'Третій' }).locator('td.cell-_dragHandle .sort-row')
    await handle.scrollIntoViewIfNeeded()
    const from = (await handle.boundingBox())!
    const to = (await rows.filter({ hasText: 'Перший' }).boundingBox())!
    const x = from.x + from.width / 2
    const y = from.y + from.height / 2

    const reorder = page.waitForResponse(
      (r) => r.url().includes('/api/reorder') && r.request().method() === 'POST',
    )
    // dnd-kit's mouse sensor starts a drag after 5 px of movement and follows each mousemove.
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x, y - 10, { steps: 5 })
    await page.mouse.move(x, to.y + to.height / 2 - 5, { steps: 20 })
    await page.mouse.up()
    expect((await reorder).ok()).toBe(true)

    await page.reload()
    await expect(rows).toHaveText([/Третій/, /Перший/, /Другий/])

    // The flat lessons list (only this teacher's lessons) follows the drag order too.
    await page.goto(`${BASE}/admin/collections/lessons`)
    await expect(page.locator('table tbody tr')).toHaveText([/Третій/, /Перший/, /Другий/])

    // The admin session cookie would bounce /login, so the site check gets its own context.
    const site = await browser.newContext()
    const sitePage = await site.newPage()
    await signIn(sitePage, teacher.email, teacher.password)
    // A teacher's dashboard redirects to the admin; let it land, or it aborts the next goto.
    await sitePage.waitForURL(/\/admin\/collections\/courses$/)
    await sitePage.goto(`${BASE}/courses/${course.id}`)
    const syllabus = sitePage
      .locator('section')
      .filter({ has: sitePage.getByRole('heading', { name: 'Програма курсу' }) })
    await expect(syllabus.getByRole('listitem')).toHaveText([/Третій/, /Перший/, /Другий/])
    await site.close()
  })
})
