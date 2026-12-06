import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { TestPreview } from '@/components/learn/test-preview'

describe('TestPreview', () => {
  it('lists questions and options without inputs', () => {
    render(
      <TestPreview
        questions={[
          {
            id: 'q',
            text: 'Питання?',
            options: [
              { id: 'a', text: 'Так' },
              { id: 'b', text: 'Ні' },
            ],
          },
        ]}
      />,
    )
    expect(screen.getByText('Питання?')).toBeInTheDocument()
    expect(screen.getByText('Так')).toBeInTheDocument()
    expect(screen.queryAllByRole('radio')).toHaveLength(0)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})
