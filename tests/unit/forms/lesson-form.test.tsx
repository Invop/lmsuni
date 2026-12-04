import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { LessonForm } from '@/components/forms/lesson-form'

const YT = 'https://www.youtube.com/watch?v=kqtD5dpn9C8'

describe('LessonForm', () => {
  it('switches type: Відео shows the URL field and hides the text editor', async () => {
    const user = userEvent.setup()
    render(<LessonForm onSubmit={vi.fn()} />)
    expect(screen.getByLabelText('Текст уроку')).toBeInTheDocument()
    expect(screen.queryByLabelText('Посилання на відео')).not.toBeInTheDocument()
    await user.click(screen.getByRole('tab', { name: 'Відео' }))
    expect(screen.getByLabelText('Посилання на відео')).toBeInTheDocument()
    expect(screen.queryByLabelText('Текст уроку')).not.toBeInTheDocument()
  })

  it('«errors» preview (text): «Вкажіть назву уроку» + «Додайте текст уроку»', async () => {
    render(<LessonForm onSubmit={vi.fn()} preview="errors" />)
    expect(await screen.findByText('Вкажіть назву уроку')).toBeInTheDocument()
    expect(screen.getByText('Додайте текст уроку')).toBeInTheDocument()
  })

  it('bad URL → «Підтримуються лише посилання YouTube або Vimeo», hint hidden', async () => {
    const user = userEvent.setup()
    render(<LessonForm onSubmit={vi.fn()} preview="errors" />)
    await screen.findByText('Вкажіть назву уроку')
    await user.click(screen.getByRole('tab', { name: 'Відео' }))
    await user.type(screen.getByLabelText('Посилання на відео'), 'https://example.com/x')
    expect(
      await screen.findByText('Підтримуються лише посилання YouTube або Vimeo'),
    ).toBeInTheDocument()
    expect(screen.queryByText('YouTube або Vimeo.')).not.toBeInTheDocument()
  })

  it('YouTube URL renders the embed iframe', () => {
    render(
      <LessonForm onSubmit={vi.fn()} defaultValues={{ title: 'Т', type: 'video', videoUrl: YT }} />,
    )
    expect(screen.getByTitle("Прев'ю відео")).toHaveAttribute(
      'src',
      'https://www.youtube-nocookie.com/embed/kqtD5dpn9C8',
    )
  })

  it("empty URL shows the placeholder «Тут з'явиться прев'ю плеєра»", () => {
    render(<LessonForm onSubmit={vi.fn()} defaultValues={{ type: 'video' }} />)
    expect(screen.getByText("Тут з'явиться прев'ю плеєра")).toBeInTheDocument()
    expect(screen.getByText('YouTube або Vimeo.')).toBeInTheDocument()
    expect(screen.queryByTitle("Прев'ю відео")).not.toBeInTheDocument()
  })

  it('«Жирний» wraps the selected text', async () => {
    const user = userEvent.setup()
    render(<LessonForm onSubmit={vi.fn()} />)
    const body = screen.getByLabelText('Текст уроку') as HTMLTextAreaElement
    await user.type(body, 'abc')
    body.setSelectionRange(0, 3)
    await user.click(screen.getByRole('button', { name: 'Жирний' }))
    expect(body).toHaveValue('**abc**')
  })

  it('submits valid text values', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn(async () => ({ ok: true as const }))
    render(<LessonForm onSubmit={onSubmit} />)
    await user.type(screen.getByLabelText('Назва'), 'Урок')
    await user.type(screen.getByLabelText('Текст уроку'), 'Привіт')
    await user.click(screen.getByRole('button', { name: 'Додати урок' }))
    expect(onSubmit).toHaveBeenCalledWith({
      title: 'Урок',
      type: 'text',
      body: 'Привіт',
      videoUrl: '',
      videoDescription: '',
    })
  })

  it('«Скасувати» calls onCancel', async () => {
    const user = userEvent.setup()
    const onCancel = vi.fn()
    render(<LessonForm onSubmit={vi.fn()} onCancel={onCancel} />)
    await user.click(screen.getByRole('button', { name: 'Скасувати' }))
    expect(onCancel).toHaveBeenCalledTimes(1)
  })

  it('server error preview shows the alert', () => {
    render(<LessonForm onSubmit={vi.fn()} preview="server" />)
    expect(screen.getByRole('alert')).toHaveTextContent('Не вдалося зберегти урок')
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Сервер не відповів. Введене лишилось у формі — спробуйте ще раз.',
    )
  })

  it('submitting preview shows «Зберігаємо…» and disables the button', () => {
    render(<LessonForm onSubmit={vi.fn()} preview="submitting" />)
    expect(screen.getByRole('button', { name: /Зберігаємо…/ })).toBeDisabled()
  })
})
