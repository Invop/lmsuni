import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { CreateCourseButton } from '@/components/site-header/create-course-button'

describe('CreateCourseButton', () => {
  it('links to course creation in the admin', () => {
    render(<CreateCourseButton />)
    expect(screen.getByRole('link', { name: 'Створити курс' })).toHaveAttribute(
      'href',
      '/admin/collections/courses/create',
    )
  })
})
