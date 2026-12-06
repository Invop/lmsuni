import { describe, expect, it } from 'vitest'

import { registerSchema } from '@/lib/validation/auth'
import { lessonSchema } from '@/lib/validation/lesson'
import { answersSchema } from '@/lib/validation/quiz-take'

import { errorsOf } from './errors-of'

const CYRILLIC = /[А-Яа-яІіЇїЄєҐґ]/

describe('fallback zod messages', () => {
  // Rules without a message of their own fall back to zod's locale, which must be Ukrainian.
  it('are Ukrainian for rules without a custom message', () => {
    const messages = [
      ...Object.values(errorsOf(registerSchema, {})),
      ...Object.values(errorsOf(lessonSchema, { title: 'Урок', type: 'audio' })),
      ...Object.values(errorsOf(answersSchema(2), { answers: ['a'] })),
    ]
    expect(messages.length).toBeGreaterThan(0)
    for (const message of messages) expect(message).toMatch(CYRILLIC)
  })
})
