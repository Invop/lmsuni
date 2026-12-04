import { describe, expect, it } from 'vitest'

import { gradeAttempt } from '@/lib/grading'

const questions = [
  {
    id: 'q1',
    options: [
      { id: 'q1a', isCorrect: true },
      { id: 'q1b', isCorrect: false },
    ],
  },
  {
    id: 'q2',
    options: [
      { id: 'q2a', isCorrect: false },
      { id: 'q2b', isCorrect: true },
      { id: 'q2c', isCorrect: false },
    ],
  },
  {
    id: 'q3',
    options: [
      { id: 'q3a', isCorrect: true },
      { id: 'q3b', isCorrect: false },
    ],
  },
]

describe('gradeAttempt', () => {
  it('рахує відсоток правильних відповідей і округлює', () => {
    const result = gradeAttempt(questions, [
      { questionId: 'q1', optionId: 'q1a' },
      { questionId: 'q2', optionId: 'q2a' },
      { questionId: 'q3', optionId: 'q3a' },
    ])
    expect(result).toEqual({ score: 67, correct: 2, total: 3, unansweredQuestionIds: [] })
  })

  it('усі правильні — 100', () => {
    const result = gradeAttempt(questions, [
      { questionId: 'q1', optionId: 'q1a' },
      { questionId: 'q2', optionId: 'q2b' },
      { questionId: 'q3', optionId: 'q3a' },
    ])
    expect(result.score).toBe(100)
  })

  it('повертає питання без відповіді', () => {
    const result = gradeAttempt(questions, [{ questionId: 'q2', optionId: 'q2b' }])
    expect(result.unansweredQuestionIds).toEqual(['q1', 'q3'])
  })

  it('варіант з іншого питання не зараховується як відповідь', () => {
    const result = gradeAttempt(questions, [
      { questionId: 'q1', optionId: 'q2b' },
      { questionId: 'q2', optionId: 'q2b' },
      { questionId: 'q3', optionId: 'q3a' },
    ])
    expect(result.unansweredQuestionIds).toEqual(['q1'])
  })
})
