import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'

import { CreateCourseDialog } from '@/components/forms/create-course-dialog'
import { CreateCourseForm } from '@/components/forms/create-course-form'

describe('CreateCourseForm', () => {
  it('«errors» preview: порожня назва + опис із 2014 символів', async () => {
    render(
      <CreateCourseForm
        onSubmit={vi.fn()}
        preview="errors"
        defaultValues={{ title: '   ', description: 'x'.repeat(2014) }}
      />,
    )
    expect(await screen.findByText('Вкажіть назву курсу')).toBeInTheDocument()
    expect(screen.getByText('Опис має містити не більше 2000 символів')).toBeInTheDocument()
    expect(screen.getByText('2014 / 2000')).toHaveClass('text-destructive')
  })

  it("лічильник оновлюється під час набору; підказка «Необов'язково.» видна", async () => {
    const user = userEvent.setup()
    render(<CreateCourseForm onSubmit={vi.fn()} />)
    expect(screen.getByText('0 / 2000')).not.toHaveClass('text-destructive')
    expect(screen.getByText("Необов'язково.")).toBeInTheDocument()
    await user.type(screen.getByLabelText('Опис'), 'Курс')
    expect(screen.getByText('4 / 2000')).toBeInTheDocument()
  })

  it('надсилає введені значення', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn(async () => ({ ok: true as const }))
    render(<CreateCourseForm onSubmit={onSubmit} />)
    await user.type(screen.getByLabelText('Назва'), 'Основи UX')
    await user.click(screen.getByRole('button', { name: 'Створити курс' }))
    expect(onSubmit).toHaveBeenCalledWith({ title: 'Основи UX', description: '' })
  })

  it('помилка сервера → alert, значення збережені', async () => {
    const user = userEvent.setup()
    render(
      <CreateCourseForm
        onSubmit={async () => ({ ok: false, error: 'unknown' })}
        defaultValues={{ title: 'Основи UX' }}
      />,
    )
    await user.click(screen.getByRole('button', { name: 'Створити курс' }))
    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Не вдалося створити курс')
    expect(alert).toHaveTextContent('Сервер не відповів. Введене збережено — спробуйте ще раз.')
    expect(screen.getByLabelText('Назва')).toHaveValue('Основи UX')
  })

  it('submitting: «Створюємо…», кнопка і поля вимкнені', () => {
    render(
      <CreateCourseForm
        onSubmit={vi.fn()}
        preview="submitting"
        defaultValues={{ title: 'Основи UX' }}
      />,
    )
    expect(screen.getByRole('button', { name: 'Створюємо…' })).toBeDisabled()
    expect(screen.getByLabelText('Назва')).toBeDisabled()
    expect(screen.getByLabelText('Назва')).toHaveValue('Основи UX')
  })

  it('«Скасувати» викликає onCancel', async () => {
    const user = userEvent.setup()
    const onCancel = vi.fn()
    render(<CreateCourseForm onSubmit={vi.fn()} onCancel={onCancel} />)
    await user.click(screen.getByRole('button', { name: 'Скасувати' }))
    expect(onCancel).toHaveBeenCalledTimes(1)
  })
})

describe('CreateCourseDialog', () => {
  it('показує заголовок, а «Скасувати» закриває діалог', async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()
    render(<CreateCourseDialog open onOpenChange={onOpenChange} onSubmit={vi.fn()} />)
    expect(screen.getByRole('dialog', { name: 'Новий курс' })).toBeInTheDocument()
    expect(
      screen.getByText('Курс створиться як чернетка. Опублікуєте, коли додасте уроки.'),
    ).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Скасувати' }))
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it('після закриття й повторного відкриття форма порожня', async () => {
    const user = userEvent.setup()
    function Host() {
      const [open, setOpen] = useState(true)
      return (
        <>
          <button onClick={() => setOpen(true)}>open</button>
          <CreateCourseDialog open={open} onOpenChange={setOpen} onSubmit={vi.fn()} />
        </>
      )
    }
    render(<Host />)
    await user.type(screen.getByLabelText('Назва'), 'Основи')
    await user.click(screen.getByRole('button', { name: 'Скасувати' }))
    await user.click(screen.getByRole('button', { name: 'open' }))
    expect(screen.getByLabelText('Назва')).toHaveValue('')
  })
})
