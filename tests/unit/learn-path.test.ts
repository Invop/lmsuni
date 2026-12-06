import { describe, expect, it } from 'vitest'

import { continueStep, lessonNeighbours, stepHref } from '@/lib/learn-path'
import { routes } from '@/lib/routes'

const ids = [11, 12, 13, 14]
const at = (completedIds: number[], hasTest = true, testPassed = false) =>
  continueStep({ lessonIds: ids, completedIds, hasTest, testPassed })

describe('continueStep', () => {
  it('returns the first lesson not completed', () => {
    expect(at([11, 12])).toEqual({ kind: 'lesson', lessonId: 13 })
  })

  it('returns the first gap, not the one after the last done', () => {
    expect(at([11, 13])).toEqual({ kind: 'lesson', lessonId: 12 })
  })

  it('ignores completed ids that are not course lessons', () => {
    expect(at([99])).toEqual({ kind: 'lesson', lessonId: 11 })
  })

  it('returns the test when all lessons are done and it is not passed', () => {
    expect(at(ids)).toEqual({ kind: 'test' })
  })

  it('returns the first lesson when everything is done', () => {
    expect(at(ids, true, true)).toEqual({ kind: 'lesson', lessonId: 11 })
    expect(at(ids, false)).toEqual({ kind: 'lesson', lessonId: 11 })
  })

  it('handles a course without lessons', () => {
    expect(
      continueStep({ lessonIds: [], completedIds: [], hasTest: true, testPassed: false }),
    ).toEqual({ kind: 'test' })
    expect(
      continueStep({ lessonIds: [], completedIds: [], hasTest: false, testPassed: false }),
    ).toBeNull()
  })
})

describe('lessonNeighbours', () => {
  it('has no prev on the first lesson', () => {
    expect(lessonNeighbours(ids, 11, true)).toEqual({
      prev: null,
      next: { kind: 'lesson', lessonId: 12 },
    })
  })

  it('leads from the last lesson to the test when there is one', () => {
    expect(lessonNeighbours(ids, 14, true)).toEqual({
      prev: { kind: 'lesson', lessonId: 13 },
      next: { kind: 'test' },
    })
  })

  it('has no next after the last lesson without a test', () => {
    expect(lessonNeighbours(ids, 14, false)).toEqual({
      prev: { kind: 'lesson', lessonId: 13 },
      next: null,
    })
  })

  it('gives null for both on an unknown lesson', () => {
    expect(lessonNeighbours(ids, 99, true)).toEqual({ prev: null, next: null })
  })
})

describe('hrefs', () => {
  it('builds step links', () => {
    expect(stepHref(5, { kind: 'lesson', lessonId: 13 })).toBe('/courses/5/lessons/13')
    expect(stepHref(5, { kind: 'test' })).toBe('/courses/5/test')
  })

  it('builds the locked course link', () => {
    expect(routes.courseLocked(5, 'test')).toBe('/courses/5?locked=test')
  })
})
