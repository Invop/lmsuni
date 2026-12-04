import { describe, expect, it } from 'vitest'

import {
  LESSON_FORMS,
  LESSON_OF_FORMS,
  countUk,
  formatPercent,
  initials,
  pluralUk,
} from '@/lib/format'

describe('countUk', () => {
  it('підставляє правильну форму слова', () => {
    expect(countUk(1, LESSON_FORMS)).toBe('1 урок')
    expect(countUk(3, LESSON_FORMS)).toBe('3 уроки')
    expect(countUk(21, LESSON_FORMS)).toBe('21 урок')
  })

  it('11–14, 12 і нуль — форма «уроків»', () => {
    expect(countUk(11, LESSON_FORMS)).toBe('11 уроків')
    expect(countUk(12, LESSON_FORMS)).toBe('12 уроків')
    expect(countUk(0, LESSON_FORMS)).toBe('0 уроків')
  })
})

describe('pluralUk', () => {
  it('повертає лише слово', () => {
    expect(pluralUk(1, LESSON_OF_FORMS)).toBe('уроку')
  })
})

describe('initials', () => {
  it('беруть перші літери двох слів', () => {
    expect(initials('Олена Коваль')).toBe('ОК')
    expect(initials('Ірина Бондар-Лисенко Петрівна')).toBe('ІБ')
  })

  it('працюють з одним словом і зайвими пробілами', () => {
    expect(initials('  ірина  ')).toBe('І')
  })
})

describe('formatPercent', () => {
  it('ставить нерозривний пробіл перед знаком %', () => {
    expect(formatPercent(54)).toBe('54\u00a0%')
  })
})
