import { describe, expect, it } from 'vitest'

import { sidebarProps } from '@/components/learn/learn-shell'
import type { LearnContext } from '@/lib/data/learn-views'

const ctx = {
  course: { id: 5, title: 'Основи JavaScript' },
  progress: 40,
  bestTestScore: 67,
  preview: false,
  test: { questionCount: 3, passingScore: 70 },
  lessons: [
    { id: 11, title: 'А', type: 'text', done: true },
    { id: 12, title: 'Б', type: 'video', done: false },
  ],
} satisfies LearnContext

describe('sidebarProps', () => {
  it('maps the context for a lesson', () => {
    expect(sidebarProps(ctx, { lessonId: 12 })).toEqual({
      courseTitle: 'Основи JavaScript',
      courseHref: '/courses/5',
      progress: 40,
      currentLessonId: 12,
      lessons: [
        { id: 11, title: 'А', type: 'text', done: true, href: '/courses/5/lessons/11' },
        { id: 12, title: 'Б', type: 'video', done: false, href: '/courses/5/lessons/12' },
      ],
      test: { href: '/courses/5/test', questionCount: 3, current: false },
    })
  })

  it('the test is current on the test page', () => {
    expect(sidebarProps(ctx, 'test')).toMatchObject({
      currentLessonId: null,
      test: { current: true },
    })
  })

  it('no test, no test entry', () => {
    expect(sidebarProps({ ...ctx, test: null }, 'test').test).toBeNull()
  })
})
