'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { Check, LoaderCircle } from 'lucide-react'
import { useEffect } from 'react'
import { useForm } from 'react-hook-form'

import { CourseFields } from '@/components/forms/course-fields'
import { FormAlert } from '@/components/forms/form-alert'
import type { FormProps } from '@/components/forms/types'
import { useSubmitFlow } from '@/components/forms/use-submit-flow'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Form } from '@/components/ui/form'
import { courseSchema, type CourseValues } from '@/lib/validation/course'

export function CourseInfoForm({
  onSubmit,
  defaultValues,
  savedValues,
  preview,
}: FormProps<CourseValues> & { defaultValues: CourseValues; savedValues?: CourseValues }) {
  const flow = useSubmitFlow({ preview })
  const form = useForm<CourseValues>({
    resolver: zodResolver(courseSchema),
    // With `savedValues`, the form starts at `defaultValues` but dirtiness is measured
    // against the stored course values.
    defaultValues: savedValues ?? defaultValues,
    values: savedValues ? defaultValues : undefined,
    resetOptions: savedValues ? { keepDefaultValues: true } : undefined,
  })

  useEffect(() => {
    if (preview === 'errors') void form.trigger()
    // The preview is a mount-time seed only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const pending = flow.status === 'submitting'
  const dirty = form.formState.isDirty || pending
  const saved = flow.status === 'success'

  const submit = form.handleSubmit(async (values) => {
    const result = await flow.run(() => onSubmit(values))
    if (result?.ok) form.reset(values, { keepDefaultValues: false })
  })

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Інформація про курс</CardTitle>
        <CardDescription>Назву й опис видно в каталозі та на сторінці курсу.</CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form method="post" onSubmit={submit} noValidate className="flex flex-col gap-4">
            {flow.error ? (
              <FormAlert
                title="Не вдалося зберегти зміни"
                description="Сервер не відповів. Зміни лишились у формі — спробуйте ще раз."
              />
            ) : null}
            <CourseFields variant="edit" disabled={pending} />
            <div className="flex flex-wrap items-center justify-end gap-3 border-t pt-4">
              {dirty ? (
                <span className="mr-auto inline-flex items-center gap-1.5 text-[13px] text-muted-foreground">
                  <span className="size-1.5 rounded-full bg-primary" aria-hidden />Є незбережені
                  зміни
                </span>
              ) : saved ? (
                <span className="mr-auto inline-flex items-center gap-1.5 text-[13px] font-medium text-success-soft-foreground">
                  <Check className="size-3.5" aria-hidden />
                  Зміни збережено
                </span>
              ) : (
                <span className="mr-auto text-[13px] text-muted-foreground">Немає змін</span>
              )}
              <Button type="submit" disabled={!form.formState.isDirty || pending}>
                {pending ? (
                  <>
                    <LoaderCircle className="animate-spin" aria-hidden />
                    Зберігаємо…
                  </>
                ) : (
                  'Зберегти'
                )}
              </Button>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  )
}
