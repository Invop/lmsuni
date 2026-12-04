import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { CourseAside } from '@/components/course/course-aside'
import { CourseSyllabus } from '@/components/course/course-syllabus'

const lessons = [
  { id: 1, title: 'Що таке JavaScript', type: 'video' as const },
  { id: 2, title: 'Змінні та типи даних', type: 'text' as const },
]
const test = { questionCount: 3, passingScore: 70 }
const summary = '2 уроки · підсумковий тест'
const testLine = '3 питання · прохідний бал 70 %'

describe('CourseSyllabus', () => {
  it('locks lessons and the test for guests', () => {
    render(
      <CourseSyllabus lessons={lessons} test={test} summary={summary} testLine={testLine} locked />,
    )
    expect(screen.getAllByRole('img', { name: 'Доступно після запису' })).toHaveLength(3)
    expect(screen.getByText('Відео')).toBeInTheDocument()
    expect(screen.getByText('Текст')).toBeInTheDocument()
    expect(screen.getByText('Підсумковий тест')).toBeInTheDocument()
    expect(screen.getByText(summary)).toBeInTheDocument()
  })

  it('shows no locks when unlocked and no test row without a test', () => {
    render(
      <CourseSyllabus
        lessons={lessons}
        test={null}
        summary="2 уроки"
        testLine={null}
        locked={false}
      />,
    )
    expect(screen.queryByRole('img', { name: 'Доступно після запису' })).toBeNull()
    expect(screen.queryByText('Підсумковий тест')).toBeNull()
  })
})

describe('CourseAside', () => {
  const facts = { lessonsLine: '2 уроки: 1 текстовий і 1 відео', testLine }

  it('guest gets the login CTA', () => {
    const { container } = render(<CourseAside {...facts} viewer="guest" />)
    expect(container.querySelector('[data-slot="separator"]')).not.toBeNull()
    expect(screen.getByRole('link', { name: 'Увійдіть, щоб записатися' })).toHaveAttribute(
      'href',
      '/login',
    )
    expect(screen.getByRole('link', { name: 'Зареєструватися' })).toHaveAttribute(
      'href',
      '/register',
    )
  })

  it('enrolled viewer gets no CTA but keeps the facts', () => {
    const { container } = render(<CourseAside {...facts} viewer="enrolled" />)
    expect(container.querySelector('[data-slot="separator"]')).toBeNull()
    expect(screen.queryByRole('link', { name: 'Увійдіть, щоб записатися' })).toBeNull()
    expect(screen.queryByRole('link', { name: 'Зареєструватися' })).toBeNull()
    expect(screen.getByText('Навчання у власному темпі')).toBeInTheDocument()
    expect(screen.getByText(facts.lessonsLine)).toBeInTheDocument()
  })

  it('omits the test fact without a test', () => {
    render(<CourseAside lessonsLine={facts.lessonsLine} testLine={null} viewer="owner" />)
    expect(screen.queryByText(testLine)).toBeNull()
  })
})
