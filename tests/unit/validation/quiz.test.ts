import { describe, expect, it } from 'vitest'

import { blankQuestion, quizSchema, removeOption } from '@/lib/validation/quiz'

import { errorsOf } from './errors-of'

describe('quizSchema', () => {
  it.each(['0', '101', '', '6.5', 'abc'])('відхиляє прохідний бал «%s»', (passingScore) => {
    expect(errorsOf(quizSchema, { passingScore, questions: [] })).toMatchObject({
      passingScore: 'Прохідний бал має бути від 1 до 100',
    })
  })

  it('вимагає хоча б одне питання', () => {
    expect(errorsOf(quizSchema, { passingScore: '60', questions: [] })).toEqual({
      questions: 'Додайте хоча б одне питання',
    })
  })

  it('показує помилки питання, варіанта і правильної відповіді одразу', () => {
    expect(
      errorsOf(quizSchema, {
        passingScore: '60',
        questions: [{ text: '', options: [{ text: 'print()' }, { text: '' }], correct: null }],
      }),
    ).toEqual({
      'questions.0.text': 'Введіть текст питання',
      'questions.0.options.1.text': 'Введіть текст варіанта',
      'questions.0.correct': 'Позначте правильну відповідь',
    })
  })

  it('відхиляє правильну відповідь поза межами варіантів', () => {
    expect(
      errorsOf(quizSchema, {
        passingScore: '60',
        questions: [{ text: 'q', options: [{ text: 'a' }, { text: 'b' }], correct: 2 }],
      }),
    ).toEqual({ 'questions.0.correct': 'Позначте правильну відповідь' })
  })

  const optionsOf = (n: number) => Array.from({ length: n }, () => ({ text: 'a' }))
  const withOptions = (options: { text: string }[], correct: number | null) =>
    errorsOf(quizSchema, { passingScore: '60', questions: [{ text: 'q', options, correct }] })

  it('вимагає щонайменше 2 варіанти', () => {
    expect(withOptions(optionsOf(1), 0)).toEqual({ 'questions.0.options': 'Мінімум 2 варіанти' })
  })

  it('дозволяє щонайбільше 5 варіантів', () => {
    expect(withOptions(optionsOf(6), 0)).toEqual({ 'questions.0.options': 'Максимум 5 варіантів' })
    expect(withOptions(optionsOf(5), 4)).toEqual({})
  })

  it('порожній список варіантів повідомляє про мінімум, а решта помилок лишається', () => {
    expect(withOptions([], null)).toEqual({
      'questions.0.options': 'Мінімум 2 варіанти',
      'questions.0.correct': 'Позначте правильну відповідь',
    })
  })

  it('перетворює прохідний бал на число', () => {
    expect(
      quizSchema.parse({
        passingScore: ' 70 ',
        questions: [{ text: 'q', options: [{ text: 'a' }, { text: 'b' }], correct: 1 }],
      }).passingScore,
    ).toBe(70)
  })
})

describe('removeOption', () => {
  const q = { text: 'q', options: [{ text: 'a' }, { text: 'b' }, { text: 'c' }], correct: 2 }

  it('зсуває правильну відповідь, якщо видалено варіант перед нею', () => {
    expect(removeOption(q, 0)).toEqual({
      ...q,
      options: [{ text: 'b' }, { text: 'c' }],
      correct: 1,
    })
  })

  it('скидає правильну відповідь, якщо видалено її саму', () => {
    expect(removeOption(q, 2).correct).toBeNull()
  })

  it('не змінює правильну відповідь, якщо видалено варіант після неї', () => {
    expect(removeOption({ ...q, correct: 0 }, 1).correct).toBe(0)
  })

  it('не видаляє варіант, коли лишилося мінімум', () => {
    const two = { ...q, options: q.options.slice(0, 2), correct: 0 }
    expect(removeOption(two, 0)).toEqual(two)
  })
})

describe('blankQuestion', () => {
  it('повертає порожнє питання з двома варіантами', () => {
    expect(blankQuestion()).toEqual({
      text: '',
      options: [{ text: '' }, { text: '' }],
      correct: null,
    })
  })

  it('щоразу повертає новий об’єкт', () => {
    expect(blankQuestion()).not.toBe(blankQuestion())
    expect(blankQuestion().options).not.toBe(blankQuestion().options)
  })
})
