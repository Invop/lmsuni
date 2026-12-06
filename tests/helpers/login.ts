import type { Page } from '@playwright/test'
import { expect } from '@playwright/test'
import { waitForHydration } from '../e2e/hydration'

export interface LoginOptions {
  page: Page
  serverURL?: string
  user: {
    email: string
    password: string
  }
}

/**
 * Logs the user into the admin panel via the login page.
 */
export async function login({
  page,
  serverURL = 'http://localhost:3000',
  user,
}: LoginOptions): Promise<void> {
  await page.goto(`${serverURL}/admin/login`)
  await waitForHydration(page)

  await page.fill('#field-email', user.email)
  await page.fill('#field-password', user.password)
  await page.click('button[type="submit"]')

  await page.waitForURL(`${serverURL}/admin`)

  const dashboardArtifact = page.locator('span[title="Головна"]')
  await expect(dashboardArtifact).toBeVisible()
}

/**
 * Signs a user in through the public `/login` page and waits for the dashboard.
 */
export async function signIn(page: Page, email: string, password: string): Promise<void> {
  await page.goto('http://localhost:3000/login')
  await waitForHydration(page)
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Пароль').fill(password)
  await page.getByRole('button', { name: 'Увійти' }).click()
  await page.waitForURL(/\/dashboard$/)
}

/**
 * Signs a teacher in through the public `/login` page. A teacher's dashboard redirects to the
 * admin; waiting for it to land keeps it from aborting the caller's next `goto`.
 */
export async function signInTeacher(page: Page, email: string, password: string): Promise<void> {
  await signIn(page, email, password)
  await page.waitForURL(/\/admin\/collections\/courses$/)
}
