import { describe, expect, it } from 'vitest'

import { answersSchema } from '@/lib/validation/quiz-take'

import { errorsOf } from './errors-of'

describe('answersSchema', () => {
  it('вимагає відповідь на кожне питання', () => {
    expect(errorsOf(answersSchema(3), { answers: ['a', '', ''] })).toEqual({
      'answers.1': 'Оберіть варіант відповіді',
      'answers.2': 'Оберіть варіант відповіді',
    })
  })
})
