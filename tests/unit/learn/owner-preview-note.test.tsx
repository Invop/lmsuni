import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { OwnerPreviewNote } from '@/components/learn/owner-preview-note'

describe('OwnerPreviewNote', () => {
  it('links to the admin course editor', () => {
    render(
      <OwnerPreviewNote
        courseId={5}
        text="Це перегляд уроку. Позначки й прогрес бачать лише студенти."
      />,
    )
    expect(screen.getByText(/Це перегляд уроку/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Редагувати в адмінці' })).toHaveAttribute(
      'href',
      '/admin/collections/courses/5',
    )
  })
})
