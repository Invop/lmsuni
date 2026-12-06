import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { loginUser, logoutUser, registerUser } from '@/lib/api/auth'
import { readFieldErrors } from '@/lib/api/payload-errors'

const json = (status: number, body: unknown = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })

const values = {
  name: 'Марія',
  email: 'maria@lms.local',
  password: 'password123',
  confirmPassword: 'password123',
}

let fetchMock: ReturnType<typeof vi.fn>

beforeEach(() => {
  fetchMock = vi.fn()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('loginUser', () => {
  it('200 → ok; надсилає JSON на /api/users/login', async () => {
    fetchMock.mockResolvedValueOnce(json(200, { user: {} }))
    expect(await loginUser({ email: 'maria@lms.local', password: 'password123' })).toEqual({
      ok: true,
    })
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/users/login',
      expect.objectContaining({
        method: 'POST',
        credentials: 'same-origin',
        body: JSON.stringify({ email: 'maria@lms.local', password: 'password123' }),
      }),
    )
  })

  it('401 → invalid-credentials', async () => {
    fetchMock.mockResolvedValueOnce(json(401))
    expect(await loginUser({ email: 'a@b.c', password: 'x' })).toEqual({
      ok: false,
      error: 'invalid-credentials',
    })
  })

  it('401 LockedAuth (п’ять невдалих спроб) → locked', async () => {
    fetchMock.mockResolvedValueOnce(
      json(401, { errors: [{ name: 'LockedAuth', message: 'Цей користувач заблокований…' }] }),
    )
    expect(await loginUser({ email: 'a@b.c', password: 'x' })).toEqual({
      ok: false,
      error: 'locked',
    })
  })

  it('500 → unknown', async () => {
    fetchMock.mockResolvedValueOnce(json(500))
    expect(await loginUser({ email: 'a@b.c', password: 'x' })).toEqual({
      ok: false,
      error: 'unknown',
    })
  })

  it('відхилений fetch → unknown', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'))
    expect(await loginUser({ email: 'a@b.c', password: 'x' })).toEqual({
      ok: false,
      error: 'unknown',
    })
  })
})

describe('registerUser', () => {
  it('надсилає лише name/email/password, потім входить', async () => {
    fetchMock.mockResolvedValueOnce(json(201, { doc: { id: 9 } })).mockResolvedValueOnce(json(200))
    expect(await registerUser(values)).toEqual({ ok: true, loggedIn: true })
    expect(fetchMock.mock.calls[0][0]).toBe('/api/users')
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
      name: values.name,
      email: values.email,
      password: values.password,
    })
    expect(fetchMock.mock.calls[1][0]).toBe('/api/users/login')
  })

  it('400 з помилкою поля email → email-taken', async () => {
    fetchMock.mockResolvedValueOnce(
      json(400, {
        errors: [
          {
            data: {
              errors: [
                { path: 'email', message: 'A user with the given email is already registered.' },
              ],
            },
          },
        ],
      }),
    )
    expect(await registerUser(values)).toEqual({ ok: false, error: 'email-taken' })
  })

  it('400 без помилки email → unknown', async () => {
    fetchMock.mockResolvedValueOnce(
      json(400, { errors: [{ data: { errors: [{ path: 'name', message: 'bad' }] } }] }),
    )
    expect(await registerUser(values)).toEqual({ ok: false, error: 'unknown' })
  })

  it('500 → unknown; відхилений fetch → unknown', async () => {
    fetchMock.mockResolvedValueOnce(json(500))
    expect(await registerUser(values)).toEqual({ ok: false, error: 'unknown' })
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'))
    expect(await registerUser(values)).toEqual({ ok: false, error: 'unknown' })
  })

  it('створено, але вхід не вдався → ok з loggedIn false', async () => {
    fetchMock.mockResolvedValueOnce(json(201, { doc: { id: 9 } })).mockResolvedValueOnce(json(500))
    expect(await registerUser(values)).toEqual({ ok: true, loggedIn: false })
  })
})

describe('logoutUser', () => {
  it('надсилає POST на /api/users/logout', async () => {
    fetchMock.mockResolvedValueOnce(json(200))
    await logoutUser()
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/users/logout',
      expect.objectContaining({ method: 'POST', credentials: 'same-origin' }),
    )
  })

  it('ковтає відхилений fetch', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'))
    await expect(logoutUser()).resolves.toBeUndefined()
  })
})

describe('readFieldErrors', () => {
  it('збирає path/message з усіх вкладених помилок', () => {
    expect(
      readFieldErrors({
        errors: [
          { data: { errors: [{ path: 'email', message: 'a' }] } },
          { data: { errors: [{ path: 'name', message: 'b' }] } },
        ],
      }),
    ).toEqual([
      { path: 'email', message: 'a' },
      { path: 'name', message: 'b' },
    ])
  })

  it('толерує сміття', () => {
    expect(readFieldErrors(null)).toEqual([])
    expect(readFieldErrors(undefined)).toEqual([])
    expect(readFieldErrors('x')).toEqual([])
    expect(readFieldErrors({ errors: 'x' })).toEqual([])
    expect(
      readFieldErrors({ errors: [null, { data: 1 }, { data: { errors: [{ path: 1 }, 5] } }] }),
    ).toEqual([])
  })
})
