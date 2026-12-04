import { describe, expect, it } from 'vitest'

import { courseSchema } from '@/lib/validation/course'

import { errorsOf } from './errors-of'

describe('courseSchema', () => {
  it('вимагає назву і обмежує опис', () => {
    expect(errorsOf(courseSchema, { title: '   ', description: 'x'.repeat(2014) })).toEqual({
      title: 'Вкажіть назву курсу',
      description: 'Опис має містити не більше 2000 символів',
    })
  })

  it('відхиляє занадто коротку назву', () => {
    expect(errorsOf(courseSchema, { title: 'ІТ', description: '' })).toEqual({
      title: 'Назва має містити від 3 до 120 символів',
    })
  })

  it('відхиляє задовгу назву', () => {
    expect(errorsOf(courseSchema, { title: 'x'.repeat(121), description: '' })).toHaveProperty(
      'title',
    )
  })

  it('приймає опис рівно на межі 2000 символів', () => {
    expect(courseSchema.safeParse({ title: 'Ок!', description: 'x'.repeat(2000) }).success).toBe(
      true,
    )
  })
})
