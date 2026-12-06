'use client'

import { zodResolver } from '@hookform/resolvers/zod'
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
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import type { LoginError } from '@/lib/api/auth'
import { loginSchema, type LoginValues } from '@/lib/validation/auth'

const MESSAGE = 'text-[13px] font-medium text-destructive'

export function LoginForm({
  onSubmit,
  defaultValues,
  preview,
}: FormProps<LoginValues, LoginError>) {
  const flow = useSubmitFlow<LoginError>({
    preview,
    previewError: 'invalid-credentials',
  })
  const [submittedEmail, setSubmittedEmail] = useState(defaultValues?.email ?? '')
  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '', ...defaultValues },
  })

  useEffect(() => {
    if (preview === 'errors') void form.trigger()
    // The preview is a mount-time seed only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (flow.status === 'success') {
    return (
      <SuccessPanel title="Вхід виконано">
        Ви увійшли як <span className="font-medium text-foreground">{submittedEmail}</span>.
      </SuccessPanel>
    )
  }

  const pending = flow.status === 'submitting'

  const submit = form.handleSubmit(async (values) => {
    setSubmittedEmail(values.email)
    await flow.run(() => onSubmit(values))
  })

  return (
    <Form {...form}>
      <form method="post" onSubmit={submit} noValidate className="flex flex-col gap-4">
        {flow.error === 'invalid-credentials' ? (
          <FormAlert title="Невірний email або пароль" />
        ) : flow.error === 'locked' ? (
          <FormAlert
            title="Забагато невдалих спроб входу"
            description="Вхід тимчасово заблоковано. Спробуйте пізніше."
          />
        ) : flow.error === 'unknown' ? (
          <FormAlert title="Не вдалося увійти. Спробуйте ще раз." />
        ) : null}
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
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
              <FormMessage className={MESSAGE} />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Пароль</FormLabel>
              <FormControl>
                <Input
                  type="password"
                  autoComplete="current-password"
                  disabled={pending}
                  {...field}
                />
              </FormControl>
              <FormMessage className={MESSAGE} />
            </FormItem>
          )}
        />
        <SubmitButton pending={pending} pendingLabel="Входимо…">
          Увійти
        </SubmitButton>
      </form>
    </Form>
  )
}
