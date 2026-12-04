import { describe, expect, it } from 'vitest'

import { testStatus, toCatalogCard, toDashboardCard } from '@/lib/data/mappers'
import type { Course, Enrollment } from '@/payload-types'

const course = {
  id: 1,
  title: 'Основи JavaScript',
  description: 'Опис',
  status: 'published',
  owner: { id: 7, name: 'Олена Коваленко' },
  lessons: { docs: [11, 12, 13, 14] },
  test: { docs: [{ id: 5, passingScore: 70, questions: [{}, {}, {}] }] },
} as unknown as Course

const enrol = (best: number | null, done = [11, 12]) =>
  ({ id: 3, user: 2, course, completedLessons: done, bestTestScore: best }) as unknown as Enrollment

describe('testStatus', () => {
  it('maps best score against the passing score', () => {
    expect(testStatus(67, 70)).toBe('failed')
    expect(testStatus(70, 70)).toBe('passed')
    expect(testStatus(null, 70)).toBe('not-attempted')
    expect(testStatus(undefined, 70)).toBe('not-attempted')
  })
})

describe('toCatalogCard', () => {
  it('builds a card without progress for guests', () => {
    expect(toCatalogCard(course)).toEqual({
      id: 1,
      title: 'Основи JavaScript',
      description: 'Опис',
      teacherName: 'Олена Коваленко',
      lessonCount: 4,
      hasTest: true,
      progress: null,
    })
  })

  it('computes progress from the enrollment', () => {
    expect(toCatalogCard(course, enrol(67)).progress).toBe(40)
    expect(toCatalogCard(course, enrol(70)).progress).toBe(60)
  })

  it('uses an empty teacher name when the owner is not populated', () => {
    expect(toCatalogCard({ ...course, owner: 7 } as unknown as Course).teacherName).toBe('')
  })
})

describe('toDashboardCard', () => {
  it('maps counts, progress and test status', () => {
    expect(toDashboardCard(enrol(67))).toMatchObject({
      courseId: 1,
      completedCount: 2,
      lessonCount: 4,
      progress: 40,
      test: { status: 'failed', bestScore: 67 },
    })
  })

  it('has no test summary for a course without a test', () => {
    const noTest = { ...enrol(null), course: { ...course, test: { docs: [] } } }
    expect(toDashboardCard(noTest as unknown as Enrollment)).toMatchObject({
      progress: 50,
      test: null,
    })
  })
})
