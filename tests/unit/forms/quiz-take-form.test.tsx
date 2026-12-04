import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { QuizTakeForm, type QuizTakeQuestion } from '@/components/forms/quiz-take-form'

const questions: QuizTakeQuestion[] = [
  {
    text: 'Яка функція виводить текст на екран?',
    opts: ['input()', 'print()', 'echo()', 'write()'],
  },
  { text: 'Який тип має значення 3.14?', opts: ['int', 'float', 'str'] },
  { text: 'Як позначається коментар у Python?', opts: ['//', '#', '/* */'] },
  { text: 'Що поверне len("тест")?', opts: ['3', '4', '5'] },
  { text: 'Яке ключове слово оголошує функцію?', opts: ['func', 'function', 'def'] },
].map((q, i) => ({
  id: `q${i + 1}`,
  text: q.text,
  options: q.opts.map((t, j) => ({ id: `q${i + 1}o${j + 1}`, text: t })),
}))

const base = {
  questions,
  passingScore: 60,
  bestScore: null as number | null,
  courseHref: '/courses/1',
}

const key = [1, 1, 1, 1, 2]
const full = key.map((k, i) => `q${i + 1}o${k + 1}`)

async function pick(user: ReturnType<typeof userEvent.setup>, qi: number, oi: number) {
  const group = screen.getByRole('radiogroup', {
    name: new RegExp(questions[qi].text.replace(/[().?]/g, '\\$&')),
  })
  const radios = group.querySelectorAll('[role=radio]')
  await user.click(radios[oi] as HTMLElement)
}

describe('QuizTakeForm', () => {
  it('counts answers: «Відповіли: 0 з 5» → «Відповіли: 1 з 5»', async () => {
    const user = userEvent.setup()
    render(<QuizTakeForm {...base} onSubmit={vi.fn()} />)
    expect(screen.getByText('Відповіли: 0 з 5')).toBeInTheDocument()
    await pick(user, 0, 1)
    expect(screen.getByText('Відповіли: 1 з 5')).toBeInTheDocument()
  })

  it('two unanswered → «Без відповіді: 2», two field errors, no submit', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    render(<QuizTakeForm {...base} onSubmit={onSubmit} />)
    await pick(user, 0, 1)
    await pick(user, 2, 1)
    await pick(user, 4, 2)
    await user.click(screen.getByRole('button', { name: 'Завершити тест' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Без відповіді: 2')
    expect(screen.getAllByText('Оберіть варіант відповіді')).toHaveLength(2)
    expect(
      screen.getByRole('radiogroup', { name: /Який тип має значення 3.14\?/ }),
    ).toHaveAttribute('aria-invalid', 'true')
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('alert goes away once every question is answered', async () => {
    const user = userEvent.setup()
    render(<QuizTakeForm {...base} onSubmit={vi.fn()} preview="errors" />)
    expect(await screen.findByRole('alert')).toHaveTextContent('Без відповіді: 5')
    for (let i = 0; i < 5; i++) await pick(user, i, key[i])
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('sends questionId/optionId pairs in order', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn(async () => ({ ok: true as const, score: 80, correct: 4, total: 5 }))
    render(<QuizTakeForm {...base} onSubmit={onSubmit} />)
    for (let i = 4; i >= 0; i--) await pick(user, i, key[i])
    await user.click(screen.getByRole('button', { name: 'Завершити тест' }))
    expect(onSubmit).toHaveBeenCalledWith(
      full.map((optionId, i) => ({ questionId: `q${i + 1}`, optionId })),
    )
    expect(await screen.findByText('Ваш результат')).toBeInTheDocument()
    // the big number and «Кращий результат» both read 80 %
    expect(screen.getAllByText('80 %')).toHaveLength(2)
  })

  it('passed result', () => {
    render(
      <QuizTakeForm
        {...base}
        onSubmit={vi.fn()}
        bestScore={40}
        preview="success"
        previewResult={{ score: 80, correct: 4, total: 5 }}
      />,
    )
    // the big number and «Кращий результат» both read 80 %
    expect(screen.getAllByText('80 %')).toHaveLength(2)
    expect(screen.getByText('Складено')).toBeInTheDocument()
    expect(screen.getByText(/Правильних відповідей/)).toHaveTextContent(
      'Правильних відповідей: 4 з 5 · прохідний бал 60 %',
    )
    expect(screen.getByText(/Кращий результат/)).toHaveTextContent('Кращий результат: 80 %')
    expect(screen.getByRole('link', { name: 'До курсу' })).toHaveAttribute('href', base.courseHref)
  })

  it('failed result keeps the better best score (design 5б)', () => {
    render(
      <QuizTakeForm
        {...base}
        onSubmit={vi.fn()}
        bestScore={40}
        preview="success"
        previewResult={{ score: 20, correct: 1, total: 5 }}
      />,
    )
    expect(screen.getByText('20 %')).toBeInTheDocument()
    expect(screen.getByText('Не складено')).toBeInTheDocument()
    expect(screen.getByText(/Кращий результат/)).toHaveTextContent('Кращий результат: 40 %')
  })

  it('«Пройти ще раз» returns to an empty form and remembers the best', async () => {
    const user = userEvent.setup()
    const results = [
      { score: 80, correct: 4, total: 5 },
      { score: 20, correct: 1, total: 5 },
    ]
    const onSubmit = vi.fn(async () => ({ ok: true as const, ...results.shift()! }))
    render(<QuizTakeForm {...base} onSubmit={onSubmit} defaultAnswers={full} />)
    await user.click(screen.getByRole('button', { name: 'Завершити тест' }))
    await user.click(await screen.findByRole('button', { name: 'Пройти ще раз' }))
    expect(screen.getByText('Відповіли: 0 з 5')).toBeInTheDocument()
    for (let i = 0; i < 5; i++) await pick(user, i, 0)
    await user.click(screen.getByRole('button', { name: 'Завершити тест' }))
    expect(await screen.findByText('20 %')).toBeInTheDocument()
    expect(screen.getByText(/Кращий результат/)).toHaveTextContent('Кращий результат: 80 %')
  })

  it('real server failure keeps the selection', async () => {
    const user = userEvent.setup()
    render(
      <QuizTakeForm
        {...base}
        onSubmit={async () => ({ ok: false, error: 'unknown' })}
        defaultAnswers={full}
      />,
    )
    await user.click(screen.getByRole('button', { name: 'Завершити тест' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Не вдалося надіслати відповіді')
    expect(screen.getByText('Відповіли: 5 з 5')).toBeInTheDocument()
  })

  it('server preview keeps the selection', () => {
    render(<QuizTakeForm {...base} onSubmit={vi.fn()} preview="server" defaultAnswers={full} />)
    expect(screen.getByRole('alert')).toHaveTextContent('Не вдалося надіслати відповіді')
    expect(screen.getByRole('alert')).toHaveTextContent(
      "Ваші відповіді збережено на сторінці. Перевірте з'єднання й надішліть ще раз.",
    )
    expect(screen.getByText('Відповіли: 5 з 5')).toBeInTheDocument()
  })

  it('pending shows «Перевіряємо…» and disables options', () => {
    render(<QuizTakeForm {...base} onSubmit={vi.fn()} preview="submitting" defaultAnswers={full} />)
    expect(screen.getByRole('button', { name: 'Перевіряємо…' })).toBeDisabled()
    for (const radio of screen.getAllByRole('radio')) expect(radio).toBeDisabled()
  })
})
