import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { ContinueCourseCard, CourseCard } from '@/components/course-card'

const base = {
  href: '/courses/1',
  title: 'Основи Python для початківців',
  description: 'Курс для тих, хто ще не писав коду.',
  teacherName: 'Ірина Бондар',
  lessonCount: 12,
  hasTest: true,
}

describe('CourseCard', () => {
  it('catalog card: link, lessons, test badge, no enrolment marks', () => {
    render(<CourseCard {...base} progress={null} />)
    expect(screen.getByRole('link')).toHaveAttribute('href', '/courses/1')
    expect(screen.getByText('12 уроків')).toBeInTheDocument()
    expect(screen.getByText('Тест')).toBeInTheDocument()
    expect(screen.queryByText('Ви записані')).not.toBeInTheDocument()
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
  })

  it('hides the test badge and the teacher row when absent', () => {
    render(<CourseCard {...base} hasTest={false} teacherName="" progress={null} />)
    expect(screen.queryByText('Тест')).not.toBeInTheDocument()
    expect(screen.queryByText('Ірина Бондар')).not.toBeInTheDocument()
  })

  it('enrolled at 0 % shows «Ви записані» without progress', () => {
    render(<CourseCard {...base} progress={0} />)
    expect(screen.getByText('Ви записані')).toBeInTheDocument()
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
  })

  it('at 54 % shows the progress block', () => {
    render(<CourseCard {...base} progress={54} />)
    expect(screen.getByText(/^54\s%$/)).toBeInTheDocument()
    expect(screen.getByRole('progressbar')).toBeInTheDocument()
    expect(screen.queryByText('Ви записані')).not.toBeInTheDocument()
  })
})

describe('ContinueCourseCard', () => {
  const cont = { ...base, completedCount: 7, progress: 54 }

  it('done count and failed test', () => {
    render(<ContinueCourseCard {...cont} test={{ status: 'failed', bestScore: 60 }} />)
    expect(screen.getByText('Пройдено 7 з 12 уроків')).toBeInTheDocument()
    expect(screen.getByText(/^Тест 60\s%$/)).toBeInTheDocument()
    expect(screen.getByText('Не складено')).toBeInTheDocument()
    expect(screen.getByText('Продовжити')).toBeInTheDocument()
    expect(screen.getByRole('progressbar')).toBeInTheDocument()
  })

  it('passed', () => {
    render(<ContinueCourseCard {...cont} test={{ status: 'passed', bestScore: 90 }} />)
    expect(screen.getByText(/^Тест 90\s%$/)).toBeInTheDocument()
    expect(screen.getByText('Складено')).toBeInTheDocument()
  })

  it('not attempted', () => {
    render(<ContinueCourseCard {...cont} test={{ status: 'not-attempted', bestScore: null }} />)
    expect(screen.getByText('Тест: спроб не було')).toBeInTheDocument()
    expect(screen.queryByText('Складено')).not.toBeInTheDocument()
  })

  it('no test shows no test line', () => {
    render(<ContinueCourseCard {...cont} test={null} />)
    expect(screen.queryByText(/Тест/)).not.toBeInTheDocument()
    expect(screen.queryByText('Складено')).not.toBeInTheDocument()
    expect(screen.queryByText('Не складено')).not.toBeInTheDocument()
  })

  it('«Пройдено 1 з 1 уроку»', () => {
    render(<ContinueCourseCard {...cont} lessonCount={1} completedCount={1} test={null} />)
    expect(screen.getByText('Пройдено 1 з 1 уроку')).toBeInTheDocument()
  })
})
