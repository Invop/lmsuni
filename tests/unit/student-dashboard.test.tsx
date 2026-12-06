import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { StudentDashboard } from '@/components/student-dashboard'
import type { DashboardCard } from '@/lib/data/mappers'

const card: DashboardCard = {
  courseId: 7,
  title: 'Основи JavaScript',
  description: 'Опис',
  teacherName: 'Олена',
  lessonCount: 4,
  completedCount: 2,
  progress: 40,
  continueHref: '/courses/7/lessons/13',
  test: { status: 'failed', bestScore: 67 },
}

describe('StudentDashboard', () => {
  it('shows the greeting and a card linking to the course', () => {
    render(<StudentDashboard cards={[card]} />)
    expect(screen.getByRole('heading', { level: 1, name: 'Мої курси' })).toBeInTheDocument()
    expect(
      screen.getByText('Вітаємо! Продовжуйте з того місця, де зупинилися.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Основи JavaScript/ })).toHaveAttribute(
      'href',
      '/courses/7/lessons/13',
    )
  })

  it('shows the empty state with a link to the catalog', () => {
    render(<StudentDashboard cards={[]} />)
    expect(
      screen.getByText('Вітаємо! Тут з’являться курси, на які ви запишетеся.'),
    ).toBeInTheDocument()
    expect(screen.getByText('Ви ще не записані на жоден курс')).toBeInTheDocument()
    expect(
      screen.getByText(
        'Оберіть курс у каталозі й запишіться — він з’явиться тут разом із вашим прогресом.',
      ),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Перейти до каталогу' })).toHaveAttribute(
      'href',
      '/courses',
    )
  })
})
