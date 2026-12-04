import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { CourseInfoForm } from '@/components/forms/course-info-form'

const base = {
  title: 'Python для початківців',
  description: 'Вивчите синтаксис Python, списки й словники.',
}

describe('CourseInfoForm', () => {
  it('починає чистою: «Немає змін», «Зберегти» вимкнена', () => {
    render(<CourseInfoForm onSubmit={vi.fn()} defaultValues={base} />)
    expect(screen.getByText('Інформація про курс')).toBeInTheDocument()
    expect(screen.getByText('Немає змін')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Зберегти' })).toBeDisabled()
  })

  it('редагування → «Є незбережені зміни», кнопка активна; успіх → «Зміни збережено», знову вимкнена', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn(async () => ({ ok: true as const }))
    render(<CourseInfoForm onSubmit={onSubmit} defaultValues={base} />)
    await user.type(screen.getByLabelText('Назва'), ' 2')
    expect(screen.getByText('Є незбережені зміни')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Зберегти' }))
    expect(onSubmit).toHaveBeenCalledWith({ ...base, title: 'Python для початківців 2' })
    expect(await screen.findByText('Зміни збережено')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Зберегти' })).toBeDisabled()
    await user.type(screen.getByLabelText('Назва'), '3')
    expect(screen.getByText('Є незбережені зміни')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Зберегти' })).toBeEnabled()
  })

  it('помилка сервера → alert, зміни лишаються у формі', async () => {
    const user = userEvent.setup()
    render(
      <CourseInfoForm
        onSubmit={async () => ({ ok: false, error: 'unknown' })}
        defaultValues={base}
      />,
    )
    await user.type(screen.getByLabelText('Назва'), '!')
    await user.click(screen.getByRole('button', { name: 'Зберегти' }))
    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Не вдалося зберегти зміни')
    expect(alert).toHaveTextContent(
      'Сервер не відповів. Зміни лишились у формі — спробуйте ще раз.',
    )
    expect(screen.getByLabelText('Назва')).toHaveValue('Python для початківців!')
    expect(screen.getByText('Є незбережені зміни')).toBeInTheDocument()
  })

  it('previews: server → alert; submitting → «Зберігаємо…»; success → «Зміни збережено»', () => {
    const { unmount } = render(
      <CourseInfoForm onSubmit={vi.fn()} defaultValues={base} preview="server" />,
    )
    expect(screen.getByRole('alert')).toHaveTextContent('Не вдалося зберегти зміни')
    unmount()
    const second = render(
      <CourseInfoForm onSubmit={vi.fn()} defaultValues={base} preview="submitting" />,
    )
    expect(screen.getByRole('button', { name: 'Зберігаємо…' })).toBeDisabled()
    expect(screen.getByLabelText('Назва')).toBeDisabled()
    expect(screen.getByLabelText('Назва')).toHaveValue(base.title)
    second.unmount()
    render(<CourseInfoForm onSubmit={vi.fn()} defaultValues={base} preview="success" />)
    expect(screen.getByText('Зміни збережено')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Зберегти' })).toBeDisabled()
  })

  it('«errors» preview показує помилки валідації', async () => {
    render(
      <CourseInfoForm
        onSubmit={vi.fn()}
        preview="errors"
        defaultValues={{ title: 'ab', description: base.description }}
      />,
    )
    expect(await screen.findByText('Назва має містити від 3 до 120 символів')).toBeInTheDocument()
  })

  describe('savedValues', () => {
    const edited = { ...base, title: 'Python для початківців: перші кроки' }

    it('savedValues ≠ defaultValues → «Є незбережені зміни», «Зберегти» активна', () => {
      render(<CourseInfoForm onSubmit={vi.fn()} defaultValues={edited} savedValues={base} />)
      expect(screen.getByLabelText('Назва')).toHaveValue(edited.title)
      expect(screen.getByText('Є незбережені зміни')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Зберегти' })).toBeEnabled()
    })

    it('preview «server» з savedValues → alert, «Є незбережені зміни», «Зберегти» активна', () => {
      render(
        <CourseInfoForm
          onSubmit={vi.fn()}
          defaultValues={edited}
          savedValues={base}
          preview="server"
        />,
      )
      expect(screen.getByRole('alert')).toHaveTextContent('Не вдалося зберегти зміни')
      expect(screen.getByText('Є незбережені зміни')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Зберегти' })).toBeEnabled()
    })

    it('успішне збереження робить надіслані значення збереженими', async () => {
      const user = userEvent.setup()
      render(
        <CourseInfoForm
          onSubmit={async () => ({ ok: true })}
          defaultValues={edited}
          savedValues={base}
        />,
      )
      await user.click(screen.getByRole('button', { name: 'Зберегти' }))
      expect(await screen.findByText('Зміни збережено')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Зберегти' })).toBeDisabled()
    })
  })
})
