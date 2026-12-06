import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { TestIntro } from '@/components/learn/test-intro'

describe('TestIntro', () => {
  it('first attempt', () => {
    render(<TestIntro questionCount={6} passingScore={60} bestScore={null} />)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Підсумковий тест')
    expect(screen.getByText('6 питань · прохідний бал 60 %')).toBeInTheDocument()
    expect(screen.getByText('Спроб ще не було')).toBeInTheDocument()
  })

  it('hideBest drops the attempts line', () => {
    render(<TestIntro questionCount={3} passingScore={70} bestScore={null} hideBest />)
    expect(screen.queryByText('Спроб ще не було')).not.toBeInTheDocument()
  })

  it('retry: best below passing', () => {
    const { container } = render(<TestIntro questionCount={10} passingScore={70} bestScore={60} />)
    expect(container).toHaveTextContent('Кращий результат: 60 %')
    expect(screen.getByText('Не складено')).toBeInTheDocument()
  })

  it('passed', () => {
    render(<TestIntro questionCount={10} passingScore={70} bestScore={80} />)
    expect(screen.getByText('Складено')).toBeInTheDocument()
  })

  it('best exactly at the passing score is passed', () => {
    render(<TestIntro questionCount={10} passingScore={70} bestScore={70} />)
    expect(screen.getByText('Складено')).toBeInTheDocument()
    expect(screen.queryByText('Не складено')).toBeNull()
  })
})
