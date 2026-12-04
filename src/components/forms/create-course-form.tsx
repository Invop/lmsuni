'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect } from 'react'
import { useForm } from 'react-hook-form'

import { CourseFields } from '@/components/forms/course-fields'
import { FormAlert } from '@/components/forms/form-alert'
import { SubmitButton } from '@/components/forms/submit-button'
import type { FormProps } from '@/components/forms/types'
import { useSubmitFlow } from '@/components/forms/use-submit-flow'
import { Button } from '@/components/ui/button'
import { Form } from '@/components/ui/form'
import { courseSchema, type CourseValues } from '@/lib/validation/course'

export function CreateCourseForm({
  onSubmit,
  defaultValues,
  preview,
  onCancel,
}: FormProps<CourseValues> & { onCancel?: () => void }) {
  const flow = useSubmitFlow({ preview })
  const form = useForm<CourseValues>({
    resolver: zodResolver(courseSchema),
    defaultValues: { title: '', description: '', ...defaultValues },
  })

  useEffect(() => {
    if (preview === 'errors') void form.trigger()
    // The preview is a mount-time seed only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const pending = flow.status === 'submitting'
  const submit = form.handleSubmit((values) => flow.run(() => onSubmit(values)))

  return (
    <Form {...form}>
      <form method="post" onSubmit={submit} noValidate className="flex flex-col gap-4">
        {flow.error ? (
          <FormAlert
            title="Не вдалося створити курс"
            description="Сервер не відповів. Введене збережено — спробуйте ще раз."
          />
        ) : null}
        <CourseFields variant="create" disabled={pending} />
        <div className="mt-1 flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" onClick={onCancel}>
            Скасувати
          </Button>
          <SubmitButton pending={pending} pendingLabel="Створюємо…" className="w-auto">
            Створити курс
          </SubmitButton>
        </div>
      </form>
    </Form>
  )
}
