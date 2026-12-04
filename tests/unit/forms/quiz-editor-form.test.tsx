import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { QuizEditorForm } from '@/components/forms/quiz-editor-form'

const valid = {
  passingScore: '70',
  questions: [
    {
      text: 'Яка функція виводить текст?',
      options: [{ text: 'echo' }, { text: 'print' }],
      correct: 1,
    },
  ],
}

describe('QuizEditorForm', () => {
  it('починає з одним питанням, двома варіантами, видалення вимкнене, «Мінімум 2 варіанти»', () => {
    render(<QuizEditorForm onSubmit={vi.fn()} />)
    expect(screen.getByText('Питання · 1')).toBeInTheDocument()
    expect(screen.getByLabelText('Прохідний бал')).toHaveValue('60')
    expect(screen.getByRole('group', { name: 'Питання 1' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Видалити варіант 1' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Видалити варіант 2' })).toBeDisabled()
    expect(screen.getByText('Мінімум 2 варіанти', { selector: 'span' })).toBeInTheDocument()
    expect(
      screen.getByText('Від 1 до 100. Зараховується найкраща спроба студента.'),
    ).toBeInTheDocument()
  })

  it('додавання до 5 варіантів вимикає «Додати варіант» і показує «Максимум 5 варіантів»', async () => {
    const user = userEvent.setup()
    render(<QuizEditorForm onSubmit={vi.fn()} />)
    const add = screen.getByRole('button', { name: 'Додати варіант' })
    await user.click(add)
    await user.click(add)
    expect(screen.queryByText('Максимум 5 варіантів')).not.toBeInTheDocument()
    await user.click(add)
    expect(add).toBeDisabled()
    expect(screen.getByText('Максимум 5 варіантів')).toBeInTheDocument()
    expect(screen.getByLabelText('Варіант 5')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Видалити варіант 1' })).toBeEnabled()
  })

  it('видалення варіанта лишає правильну відповідь на тому ж тексті', async () => {
    const user = userEvent.setup()
    render(<QuizEditorForm onSubmit={vi.fn()} />)
    await user.click(screen.getByRole('button', { name: 'Додати варіант' }))
    await user.type(screen.getByLabelText('Варіант 1'), 'a')
    await user.type(screen.getByLabelText('Варіант 2'), 'b')
    await user.type(screen.getByLabelText('Варіант 3'), 'c')
    await user.click(screen.getByRole('radio', { name: 'Правильна відповідь: варіант 3' }))
    await user.click(screen.getByRole('button', { name: 'Видалити варіант 1' }))
    expect(screen.getByRole('radio', { name: 'Правильна відповідь: варіант 2' })).toBeChecked()
    expect(screen.getByLabelText('Варіант 2')).toHaveValue('c')
    expect(screen.getByLabelText('Варіант 1')).toHaveValue('b')
    expect(screen.queryByLabelText('Варіант 3')).not.toBeInTheDocument()
  })

  it('видалення позначеного варіанта скидає правильну відповідь', async () => {
    const user = userEvent.setup()
    render(<QuizEditorForm onSubmit={vi.fn()} />)
    await user.click(screen.getByRole('button', { name: 'Додати варіант' }))
    await user.click(screen.getByRole('radio', { name: 'Правильна відповідь: варіант 2' }))
    await user.click(screen.getByRole('button', { name: 'Видалити варіант 2' }))
    for (const radio of screen.getAllByRole('radio')) expect(radio).not.toBeChecked()
  })

  it('прев’ю «errors» відтворює стан 2а', async () => {
    render(
      <QuizEditorForm
        onSubmit={vi.fn()}
        preview="errors"
        defaultValues={{
          passingScore: '0',
          questions: [
            { text: '', options: [{ text: 'print()' }, { text: '' }], correct: null },
            {
              text: 'Як позначається коментар у Python?',
              options: ['//', '#', '--', '/* */', '%'].map((text) => ({ text })),
              correct: 1,
            },
          ],
        }}
      />,
    )
    for (const m of [
      'Прохідний бал має бути від 1 до 100',
      'Введіть текст питання',
      'Введіть текст варіанта',
      'Позначте правильну відповідь',
    ])
      expect(await screen.findByText(m)).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'Додати варіант' })[1]).toBeDisabled()
    expect(
      screen.queryByText('Від 1 до 100. Зараховується найкраща спроба студента.'),
    ).not.toBeInTheDocument()
  })

  it('видалення всіх питань → «Питань ще немає» і «Додайте хоча б одне питання» після відправки', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    render(<QuizEditorForm onSubmit={onSubmit} />)
    await user.click(screen.getByRole('button', { name: 'Видалити питання 1' }))
    expect(screen.getByText('Питань ще немає')).toBeInTheDocument()
    expect(screen.getByText('Питання · 0')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Зберегти тест' }))
    expect(await screen.findByText('Додайте хоча б одне питання')).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
    await user.click(screen.getByRole('button', { name: 'Додати питання' }))
    expect(screen.getByRole('group', { name: 'Питання 1' })).toBeInTheDocument()
  })

  it('коректна відправка передає розібрані значення', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn().mockResolvedValue({ ok: true })
    render(<QuizEditorForm onSubmit={onSubmit} />)
    const score = screen.getByLabelText('Прохідний бал')
    await user.clear(score)
    await user.type(score, '70')
    await user.type(screen.getByLabelText('Текст питання'), 'Яка функція виводить текст?')
    await user.type(screen.getByLabelText('Варіант 1'), 'echo')
    await user.type(screen.getByLabelText('Варіант 2'), 'print')
    await user.click(screen.getByRole('radio', { name: 'Правильна відповідь: варіант 2' }))
    await user.click(screen.getByRole('button', { name: 'Зберегти тест' }))
    expect(onSubmit).toHaveBeenCalledWith({
      passingScore: 70,
      questions: [
        {
          text: 'Яка функція виводить текст?',
          options: [{ text: 'echo' }, { text: 'print' }],
          correct: 1,
        },
      ],
    })
    expect(await screen.findByText('Тест збережено')).toBeInTheDocument()
  })

  it('питання нумеруються з 1, а «Додати питання» додає порожнє', async () => {
    const user = userEvent.setup()
    render(<QuizEditorForm onSubmit={vi.fn()} defaultValues={valid} />)
    await user.click(screen.getByRole('button', { name: 'Додати питання' }))
    const second = screen.getByRole('group', { name: 'Питання 2' })
    expect(within(second).getByLabelText('Текст питання')).toHaveValue('')
    expect(screen.getByText('Питання · 2')).toBeInTheDocument()
  })

  it('прев’ю «success» показує «Тест збережено», «server» — алерт, «submitting» — «Зберігаємо…»', () => {
    const { unmount } = render(
      <QuizEditorForm onSubmit={vi.fn()} preview="success" defaultValues={valid} />,
    )
    expect(screen.getByText('Тест збережено')).toBeInTheDocument()
    unmount()
    const s = render(<QuizEditorForm onSubmit={vi.fn()} preview="server" defaultValues={valid} />)
    expect(screen.getByRole('alert')).toHaveTextContent('Не вдалося зберегти тест')
    s.unmount()
    render(<QuizEditorForm onSubmit={vi.fn()} preview="submitting" defaultValues={valid} />)
    expect(screen.getByRole('button', { name: 'Зберігаємо…' })).toBeDisabled()
    expect(screen.getByLabelText('Прохідний бал')).toBeDisabled()
  })
})
