import { describe, expect, it } from 'vitest'

import { answersSchema, attemptAnswersSchema } from '@/lib/validation/quiz-take'

import { errorsOf } from './errors-of'

describe('answersSchema', () => {
  it('вимагає відповідь на кожне питання', () => {
    expect(errorsOf(answersSchema(3), { answers: ['a', '', ''] })).toEqual({
      'answers.1': 'Оберіть варіант відповіді',
      'answers.2': 'Оберіть варіант відповіді',
    })
  })
})

describe('attemptAnswersSchema', () => {
  it('приймає непорожній масив пар id', () => {
    expect(attemptAnswersSchema.safeParse([{ questionId: 'q', optionId: 'o' }]).success).toBe(true)
  })
  it('відхиляє порожній масив, порожній id і не масив', () => {
    expect(attemptAnswersSchema.safeParse([]).success).toBe(false)
    expect(attemptAnswersSchema.safeParse([{ questionId: '', optionId: 'o' }]).success).toBe(false)
    expect(attemptAnswersSchema.safeParse('x').success).toBe(false)
  })
})
