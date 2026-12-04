import { render, screen } from '@testing-library/react'
import { BookOpen } from 'lucide-react'
import { describe, expect, it } from 'vitest'

import { EmptyState } from '@/components/empty-state'

const props = {
  icon: BookOpen,
  title: 'Ви ще не записані на жоден курс',
  text: 'Оберіть курс у каталозі й запишіться.',
}

describe('EmptyState', () => {
  it('renders the title as h2 and the text', () => {
    render(<EmptyState {...props} />)
    expect(screen.getByRole('heading', { level: 2, name: props.title })).toBeInTheDocument()
    expect(screen.getByText(props.text)).toBeInTheDocument()
  })

  it('renders the action link only when given', () => {
    const { rerender } = render(<EmptyState {...props} />)
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
    rerender(<EmptyState {...props} action={{ label: 'Перейти до каталогу', href: '/' }} />)
    expect(screen.getByRole('link', { name: 'Перейти до каталогу' })).toHaveAttribute('href', '/')
  })
})
