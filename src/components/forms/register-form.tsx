'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'

import { FormAlert } from '@/components/forms/form-alert'
import { SubmitButton } from '@/components/forms/submit-button'
import { SuccessPanel } from '@/components/forms/success-panel'
import type { FormProps } from '@/components/forms/types'
import { useSubmitFlow } from '@/components/forms/use-submit-flow'
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { routes } from '@/lib/routes'
import { registerSchema, type RegisterValues } from '@/lib/validation/auth'

const MESSAGE = 'text-[13px] font-medium text-destructive'

export function RegisterForm({
  onSubmit,
  defaultValues,
  preview,
}: FormProps<RegisterValues, 'email-taken'>) {
  const flow = useSubmitFlow<'email-taken'>({ preview, previewError: 'email-taken' })
  const [submittedEmail, setSubmittedEmail] = useState(defaultValues?.email ?? '')
  const form = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: '', email: '', password: '', confirmPassword: '', ...defaultValues },
  })

  useEffect(() => {
    if (preview === 'errors') void form.trigger()
    if (preview === 'server') form.setError('email', { type: 'server' })
    // The preview is a mount-time seed only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (flow.status === 'success') {
    return (
      <SuccessPanel title="Обліковий запис створено">
        Ви увійшли як <span className="font-medium text-foreground">{submittedEmail}</span>.
      </SuccessPanel>
    )
  }

  const pending = flow.status === 'submitting'

  const submit = form.handleSubmit(async (values) => {
    setSubmittedEmail(values.email)
    const result = await flow.run(() => onSubmit(values))
    if (result && !result.ok && result.error === 'email-taken') {
      form.setError('email', { type: 'server' })
    }
  })

  return (
    <Form {...form}>
      <form method="post" onSubmit={submit} noValidate className="flex flex-col gap-4">
        {flow.error === 'unknown' ? (
          <FormAlert title="Не вдалося зареєструватися. Спробуйте ще раз." />
        ) : null}
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Ім&apos;я</FormLabel>
              <FormControl>
                <Input autoComplete="name" disabled={pending} {...field} />
              </FormControl>
              <FormMessage className={MESSAGE} />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="email"
          render={({ field, fieldState }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <Input
                  type="email"
                  autoComplete="email"
                  placeholder="name@example.com"
                  disabled={pending}
                  {...field}
                />
              </FormControl>
              {fieldState.error?.type === 'server' ? (
                <p className={MESSAGE}>
                  Цей email уже зареєстровано.{' '}
                  <Link
                    href={routes.login}
                    className="font-semibold text-primary underline underline-offset-2"
                  >
                    Увійти
                  </Link>
                </p>
              ) : (
                <FormMessage className={MESSAGE} />
              )}
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="password"
          render={({ field, fieldState }) => (
            <FormItem>
              <FormLabel>Пароль</FormLabel>
              <FormControl>
                <Input type="password" autoComplete="new-password" disabled={pending} {...field} />
              </FormControl>
              {fieldState.error ? null : (
                <FormDescription className="text-[13px]">Щонайменше 8 символів</FormDescription>
              )}
              <FormMessage className={MESSAGE} />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="confirmPassword"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Повтор пароля</FormLabel>
              <FormControl>
                <Input type="password" autoComplete="new-password" disabled={pending} {...field} />
              </FormControl>
              <FormMessage className={MESSAGE} />
            </FormItem>
          )}
        />
        <SubmitButton pending={pending} pendingLabel="Реєструємо…">
          Зареєструватися
        </SubmitButton>
      </form>
    </Form>
  )
}
