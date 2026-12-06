import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { LessonPager } from '@/components/learn/lesson-pager'

describe('LessonPager', () => {
  it('a null href is a disabled button, a set one is a link', () => {
    render(<LessonPager prevHref={null} nextHref="/courses/5/test" />)
    expect(screen.getByRole('button', { name: 'Попередній' })).toBeDisabled()
    expect(screen.getByRole('link', { name: 'Наступний' })).toHaveAttribute(
      'href',
      '/courses/5/test',
    )
  })

  it('both set: two links', () => {
    render(<LessonPager prevHref="/a" nextHref="/b" />)
    expect(screen.getByRole('link', { name: 'Попередній' })).toHaveAttribute('href', '/a')
    expect(screen.getByRole('link', { name: 'Наступний' })).toHaveAttribute('href', '/b')
  })
})
