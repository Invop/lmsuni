import { describe, expect, it } from 'vitest'

import { computeProgress, isTestPassed } from '@/lib/progress'

describe('isTestPassed', () => {
  it('складено, якщо найкраща спроба ≥ прохідного балу', () => {
    expect(isTestPassed(60, 60)).toBe(true)
    expect(isTestPassed(100, 60)).toBe(true)
  })

  it('не складено нижче прохідного балу або без спроб', () => {
    expect(isTestPassed(59, 60)).toBe(false)
    expect(isTestPassed(null, 60)).toBe(false)
    expect(isTestPassed(undefined, 60)).toBe(false)
  })
})

describe('computeProgress', () => {
  it('курс без тесту: пройдені уроки / усі уроки', () => {
    expect(
      computeProgress({ lessonIds: [1, 2, 3, 4], completedLessonIds: [1], hasTest: false }),
    ).toBe(25)
  })

  it('курс з тестом: тест рахується як ще один крок', () => {
    // (2 уроки + тест) / (3 уроки + тест) = 3/4
    expect(
      computeProgress({
        lessonIds: [1, 2, 3],
        completedLessonIds: [1, 2],
        hasTest: true,
        testPassed: true,
      }),
    ).toBe(75)
  })

  it('нескладений тест не додає кроку', () => {
    expect(
      computeProgress({
        lessonIds: [1, 2, 3],
        completedLessonIds: [1, 2, 3],
        hasTest: true,
        testPassed: false,
      }),
    ).toBe(75)
  })

  it('округлює до цілого відсотка', () => {
    expect(computeProgress({ lessonIds: [1, 2, 3], completedLessonIds: [1], hasTest: false })).toBe(
      33,
    )
    expect(
      computeProgress({ lessonIds: [1, 2, 3], completedLessonIds: [1, 2], hasTest: false }),
    ).toBe(67)
  })

  it('ігнорує позначки видалених уроків і дублікати', () => {
    expect(
      computeProgress({ lessonIds: [1, 2], completedLessonIds: [1, 1, 99], hasTest: false }),
    ).toBe(50)
  })

  it('порожній курс дає 0', () => {
    expect(computeProgress({ lessonIds: [], completedLessonIds: [], hasTest: false })).toBe(0)
  })
})
