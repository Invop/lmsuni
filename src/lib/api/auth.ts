import type { ActionResult } from '@/components/forms/types'
import { isLockedLogin, readFieldErrors, readJson } from '@/lib/api/payload-errors'
import type { LoginValues, RegisterValues } from '@/lib/validation/auth'

const post = (url: string, body?: unknown) =>
  fetch(url, {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

export type LoginError = 'invalid-credentials' | 'locked'

export async function loginUser(v: LoginValues): Promise<ActionResult<LoginError>> {
  try {
    const response = await post('/api/users/login', { email: v.email, password: v.password })
    if (response.ok) return { ok: true }
    if (response.status === 401) {
      // Payload locks an account after five failed attempts and answers 401 then too.
      const locked = isLockedLogin(await readJson(response))
      return { ok: false, error: locked ? 'locked' : 'invalid-credentials' }
    }
    return { ok: false, error: 'unknown' }
  } catch {
    return { ok: false, error: 'unknown' }
  }
}

export async function registerUser(
  v: RegisterValues,
): Promise<ActionResult<'email-taken', { loggedIn: boolean }>> {
  try {
    const response = await post('/api/users', {
      name: v.name,
      email: v.email,
      password: v.password,
    })
    if (!response.ok) {
      const taken = readFieldErrors(await readJson(response)).some((e) => e.path === 'email')
      return { ok: false, error: taken ? 'email-taken' : 'unknown' }
    }
    const login = await loginUser({ email: v.email, password: v.password })
    return { ok: true, loggedIn: login.ok }
  } catch {
    return { ok: false, error: 'unknown' }
  }
}

export async function logoutUser(): Promise<void> {
  try {
    await post('/api/users/logout')
  } catch {
    // logging out must never throw
  }
}
