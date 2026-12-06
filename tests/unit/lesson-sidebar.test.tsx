import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { LessonSidebar } from '@/components/lesson-sidebar'

const TITLES = [
  'Що таке програмування і навіщо Python',
  'Встановлення Python і VS Code',
  'Змінні та типи даних',
  'Введення й виведення',
  'Умовні оператори',
  'Цикли for і while',
  'Списки й кортежі',
  'Словники та множини',
  'Функції',
  'Робота з файлами',
  'Обробка винятків',
  'Міні-проєкт: консольний щоденник',
]
const VIDEO = new Set([1, 2, 6, 9])
const lessons = TITLES.map((title, i) => ({
  id: i + 1,
  title,
  type: VIDEO.has(i + 1) ? ('video' as const) : ('text' as const),
  href: `/courses/1/lessons/${i + 1}`,
  done: i + 1 <= 7,
}))

const props = {
  courseTitle: 'Основи Python для початківців',
  courseHref: '/courses/1',
  progress: 54,
  lessons,
}

describe('LessonSidebar', () => {
  it('marks done lessons, the current lesson and the test', () => {
    render(
      <LessonSidebar
        {...props}
        currentLessonId={8}
        test={{ href: '/courses/1/test', questionCount: 10, current: false }}
      />,
    )
    expect(screen.getAllByRole('img', { name: 'Пройдено' })).toHaveLength(7)
    const current = screen.getByRole('link', { name: /8\. Словники та множини/ })
    expect(current).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: /7\. Списки й кортежі/ })).not.toHaveAttribute(
      'aria-current',
    )
    expect(screen.getAllByRole('img', { name: 'Відео' })).toHaveLength(4)
    expect(screen.getByText('10 питань')).toBeInTheDocument()
    expect(screen.getByText(/^54\s%$/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /До курсу/ })).toHaveAttribute('href', '/courses/1')
    expect(screen.getByRole('navigation', { name: 'Уроки курсу' })).toBeInTheDocument()
  })

  it('hides the progress block without progress', () => {
    render(<LessonSidebar {...props} progress={null} />)
    expect(screen.queryByText('Прогрес курсу')).not.toBeInTheDocument()
  })

  it('marks the test as current and omits it when not given', () => {
    const { rerender } = render(
      <LessonSidebar
        {...props}
        test={{ href: '/courses/1/test', questionCount: 1, current: true }}
      />,
    )
    const test = screen.getByRole('link', { name: /Тест/ })
    expect(test).toHaveAttribute('aria-current', 'page')
    expect(test).toHaveAttribute('href', '/courses/1/test')
    expect(screen.getByText('1 питання')).toBeInTheDocument()
    rerender(<LessonSidebar {...props} />)
    expect(screen.queryByRole('link', { name: /Тест/ })).not.toBeInTheDocument()
  })
})
