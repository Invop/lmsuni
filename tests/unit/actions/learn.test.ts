import { refresh } from 'next/cache'
import { redirect } from 'next/navigation'
import type { Payload } from 'payload'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { enrollAction, setLessonDoneAction, submitTestAction } from '@/lib/actions/learn'
import { enroll, setLessonDone, submitAttempt } from '@/lib/data/learn-writes'
import { getPayloadClient } from '@/lib/data/payload'
import { getCurrentUser } from '@/lib/data/session'
import type { User } from '@/payload-types'

vi.mock('next/cache', () => ({ refresh: vi.fn() }))
vi.mock('next/navigation', () => ({
  redirect: vi.fn(() => {
    throw new Error('NEXT_REDIRECT')
  }),
}))
vi.mock('@/lib/data/session', () => ({ getCurrentUser: vi.fn() }))
vi.mock('@/lib/data/payload', () => ({ getPayloadClient: vi.fn() }))
vi.mock('@/lib/data/learn-writes', () => ({
  enroll: vi.fn(),
  setLessonDone: vi.fn(),
  submitAttempt: vi.fn(),
}))

const user = { id: 7, email: 'student@lms.local' } as User
const payload = { local: true } as unknown as Payload
const answers = [
  { questionId: 'q1', optionId: 'o1' },
  { questionId: 'q2', optionId: 'o4' },
]

const form = (entries: Record<string, string>) => {
  const data = new FormData()
  for (const [key, value] of Object.entries(entries)) data.set(key, value)
  return data
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(getCurrentUser).mockResolvedValue(user)
  vi.mocked(getPayloadClient).mockResolvedValue(payload)
})

describe('enrollAction', () => {
  it('no user → redirect to login, no write', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(null)
    await expect(enrollAction(null, form({ courseId: '5' }))).rejects.toThrow('NEXT_REDIRECT')
    expect(redirect).toHaveBeenCalledWith('/login')
    expect(enroll).not.toHaveBeenCalled()
  })

  it.each(['abc', '1.5', '9007199254740993'])('courseId %s → unknown, no write', async (id) => {
    expect(await enrollAction(null, form({ courseId: id }))).toEqual({
      ok: false,
      error: 'unknown',
    })
    expect(enroll).not.toHaveBeenCalled()
    expect(refresh).not.toHaveBeenCalled()
  })

  it('enrolled → ok and refresh', async () => {
    vi.mocked(enroll).mockResolvedValue({ ok: true })
    expect(await enrollAction(null, form({ courseId: '5' }))).toEqual({ ok: true })
    expect(enroll).toHaveBeenCalledWith(payload, user, 5)
    expect(refresh).toHaveBeenCalledOnce()
  })

  it('already enrolled → ok and refresh', async () => {
    vi.mocked(enroll).mockResolvedValue({ ok: false, error: 'already-enrolled' })
    expect(await enrollAction(null, form({ courseId: '5' }))).toEqual({ ok: true })
    expect(refresh).toHaveBeenCalledOnce()
  })

  it.each(['unavailable', 'unknown'] as const)('%s → unknown, no refresh', async (error) => {
    vi.mocked(enroll).mockResolvedValue({ ok: false, error })
    expect(await enrollAction(null, form({ courseId: '5' }))).toEqual({
      ok: false,
      error: 'unknown',
    })
    expect(refresh).not.toHaveBeenCalled()
  })
})

describe('setLessonDoneAction', () => {
  it('no user → redirect to login, no write', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(null)
    await expect(setLessonDoneAction(null, form({ lessonId: '13', done: 'true' }))).rejects.toThrow(
      'NEXT_REDIRECT',
    )
    expect(redirect).toHaveBeenCalledWith('/login')
    expect(setLessonDone).not.toHaveBeenCalled()
  })

  it.each<Record<string, string>>([
    { lessonId: 'abc', done: 'true' },
    { lessonId: '1.5', done: 'true' },
    { lessonId: '13', done: 'toggle' },
    { lessonId: '13' },
  ])('$lessonId / $done → unknown, no write', async (entries) => {
    expect(await setLessonDoneAction(null, form(entries))).toEqual({
      ok: false,
      error: 'unknown',
    })
    expect(setLessonDone).not.toHaveBeenCalled()
    expect(refresh).not.toHaveBeenCalled()
  })

  it.each([
    ['true', true],
    ['false', false],
  ] as const)('done=%s posts the desired state, then refresh', async (done, expected) => {
    vi.mocked(setLessonDone).mockResolvedValue({ ok: true, courseId: 5, done: expected })
    expect(await setLessonDoneAction(null, form({ lessonId: '13', done }))).toEqual({ ok: true })
    expect(setLessonDone).toHaveBeenCalledWith(payload, user, 13, expected)
    expect(refresh).toHaveBeenCalledOnce()
  })

  it('a failed write → unknown, no refresh', async () => {
    vi.mocked(setLessonDone).mockResolvedValue({ ok: false, error: 'not-enrolled' })
    expect(await setLessonDoneAction(null, form({ lessonId: '13', done: 'true' }))).toEqual({
      ok: false,
      error: 'unknown',
    })
    expect(refresh).not.toHaveBeenCalled()
  })
})

describe('submitTestAction', () => {
  it('no user → redirect to login, no write', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(null)
    await expect(submitTestAction(5, answers)).rejects.toThrow('NEXT_REDIRECT')
    expect(redirect).toHaveBeenCalledWith('/login')
    expect(submitAttempt).not.toHaveBeenCalled()
  })

  it.each([
    ['a fractional course id', 1.5, answers],
    ['no answers', 5, []],
    ['an empty option id', 5, [{ questionId: 'q1', optionId: '' }]],
    ['garbage', 5, 'garbage'],
  ])('%s → unknown, no write', async (_case, courseId, input) => {
    expect(await submitTestAction(courseId, input as typeof answers)).toEqual({
      ok: false,
      error: 'unknown',
    })
    expect(submitAttempt).not.toHaveBeenCalled()
    expect(refresh).not.toHaveBeenCalled()
  })

  it('graded → the result and refresh', async () => {
    vi.mocked(submitAttempt).mockResolvedValue({ ok: true, score: 67, correct: 2, total: 3 })
    expect(await submitTestAction(5, answers)).toEqual({
      ok: true,
      score: 67,
      correct: 2,
      total: 3,
    })
    expect(submitAttempt).toHaveBeenCalledWith(payload, user, 5, answers)
    expect(refresh).toHaveBeenCalledOnce()
  })

  it('a failed write → unknown, no refresh', async () => {
    vi.mocked(submitAttempt).mockResolvedValue({ ok: false, error: 'not-enrolled' })
    expect(await submitTestAction(5, answers)).toEqual({ ok: false, error: 'unknown' })
    expect(refresh).not.toHaveBeenCalled()
  })
})
