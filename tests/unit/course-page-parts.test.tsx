import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { toast } from 'sonner'
import { describe, expect, it, vi } from 'vitest'

import { CourseAside } from '@/components/course/course-aside'
import { CourseSyllabus } from '@/components/course/course-syllabus'
import { enrollAction } from '@/lib/actions/learn'

vi.mock('@/lib/actions/learn', () => ({ enrollAction: vi.fn() }))
vi.mock('sonner')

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

const enrolledLearner = {
  progress: 54,
  completedLessonIds: [],
  continueHref: '/courses/5/lessons/13',
}

describe('CourseAside', () => {
  const facts = { courseId: 5, lessonsLine: '2 уроки: 1 текстовий і 1 відео', testLine }

  it('guest gets the login CTA', () => {
    const { container } = render(<CourseAside {...facts} viewer="guest" learner={null} />)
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

  it('enrolled viewer gets no login CTA but keeps the facts', () => {
    render(<CourseAside {...facts} viewer="enrolled" learner={enrolledLearner} />)
    expect(screen.queryByRole('link', { name: 'Увійдіть, щоб записатися' })).toBeNull()
    expect(screen.queryByRole('link', { name: 'Зареєструватися' })).toBeNull()
    expect(screen.getByText('Навчання у власному темпі')).toBeInTheDocument()
    expect(screen.getByText(facts.lessonsLine)).toBeInTheDocument()
  })

  it('omits the test fact without a test', () => {
    render(
      <CourseAside
        courseId={5}
        lessonsLine={facts.lessonsLine}
        testLine={null}
        viewer="owner"
        learner={null}
      />,
    )
    expect(screen.queryByText(testLine)).toBeNull()
  })

  it('student: enrol form', () => {
    const { container } = render(<CourseAside {...facts} viewer="student" learner={null} />)
    expect(screen.getByRole('button', { name: 'Записатися' })).toBeEnabled()
    expect(container.querySelector('input[name="courseId"]')).toHaveValue('5')
    expect(
      screen.getByText('Запишіться, щоб відкрити уроки й зберігати прогрес.'),
    ).toBeInTheDocument()
  })

  it('enrolled: progress and continue', () => {
    render(<CourseAside {...facts} viewer="enrolled" learner={enrolledLearner} />)
    expect(screen.getByText('Ви записані на курс')).toBeInTheDocument()
    expect(screen.getByText('54 %')).toBeInTheDocument()
    expect(screen.getByRole('progressbar', { name: 'Ваш прогрес' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Продовжити навчання' })).toHaveAttribute(
      'href',
      '/courses/5/lessons/13',
    )
  })

  it('another teacher: no enrol, an explanation instead', () => {
    render(<CourseAside {...facts} viewer="teacher" learner={null} />)
    expect(screen.getByText('Викладачі не записуються на курси.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Записатися' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Увійдіть, щоб записатися' })).not.toBeInTheDocument()
  })

  it('owner: edit link, no enrol', () => {
    render(<CourseAside {...facts} viewer="owner" learner={null} />)
    expect(screen.getByText('Це ваш курс.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Редагувати курс' })).toHaveAttribute(
      'href',
      '/admin/collections/courses/5',
    )
    expect(screen.queryByRole('button', { name: 'Записатися' })).toBeNull()
  })

  it('the superadmin is told whose view this is and can still edit', () => {
    render(<CourseAside {...facts} viewer="owner" asSuperAdmin learner={null} />)
    expect(screen.getByText('Ви переглядаєте курс як суперадмін.')).toBeInTheDocument()
    expect(screen.queryByText('Це ваш курс.')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Редагувати курс' })).toHaveAttribute(
      'href',
      '/admin/collections/courses/5',
    )
  })

  it('student → enrolled: the refresh that swaps the aside keeps the toast', async () => {
    let finish: (value: { ok: true }) => void = () => {}
    vi.mocked(enrollAction).mockReturnValue(new Promise((resolve) => (finish = resolve)))
    const { rerender } = render(<CourseAside {...facts} viewer="student" learner={null} />)
    await userEvent.click(screen.getByRole('button', { name: 'Записатися' }))
    // Next commits the action result and the refreshed (enrolled) tree in one transition.
    await act(async () => {
      rerender(<CourseAside {...facts} viewer="enrolled" learner={enrolledLearner} />)
      finish({ ok: true })
    })
    expect(screen.getByRole('link', { name: 'Продовжити навчання' })).toBeInTheDocument()
    expect(toast.success).toHaveBeenCalledExactlyOnceWith('Ви записані на курс')
  })
})

describe('CourseSyllabus for an enrolled student', () => {
  it('links and done marks, no locks', () => {
    render(
      <CourseSyllabus
        summary="2 уроки · тест"
        testLine="3 питання"
        locked={false}
        lessons={[
          {
            id: 11,
            title: 'Що таке JavaScript',
            type: 'text',
            href: '/courses/5/lessons/11',
            done: true,
          },
          { id: 12, title: 'Функції', type: 'video', href: '/courses/5/lessons/12', done: false },
        ]}
        test={{ questionCount: 3, passingScore: 70, href: '/courses/5/test' }}
      />,
    )
    expect(screen.getByRole('link', { name: 'Що таке JavaScript' })).toHaveAttribute(
      'href',
      '/courses/5/lessons/11',
    )
    expect(screen.getByRole('link', { name: /Підсумковий тест/ })).toHaveAttribute(
      'href',
      '/courses/5/test',
    )
    expect(screen.getAllByRole('img', { name: 'Пройдено' })).toHaveLength(1)
    expect(screen.queryByRole('img', { name: 'Доступно після запису' })).toBeNull()
  })
})
