import { describe, expect, it } from 'vitest'

import { searchQuerySchema } from '@/lib/validation/search'

import { errorsOf } from './errors-of'

describe('searchQuerySchema', () => {
  it('відхиляє запит довший за 100 символів', () => {
    expect(errorsOf(searchQuerySchema, 'x'.repeat(101))).toEqual({
      '': 'Запит задовгий — до 100 символів',
    })
  })

  it('обрізає пробіли', () => {
    expect(searchQuerySchema.parse('  python  ')).toBe('python')
  })
})
