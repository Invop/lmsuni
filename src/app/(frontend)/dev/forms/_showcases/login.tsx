'use client'

import Link from 'next/link'

import { AuthCard } from '@/components/auth-card'
import { LoginForm } from '@/components/forms/login-form'
import type { FormPreview } from '@/components/forms/types'
import { routes } from '@/lib/routes'
import type { LoginValues } from '@/lib/validation/auth'

import { ColumnItem, StateColumn } from '../_components/state-column'
import { simulate } from '../_lib/demo'

const OK: LoginValues = { email: 'olena.koval@example.com', password: 'Kvitka-2024' }
const WRONG: LoginValues = { email: 'olena.koval@example.com', password: 'kvitka2024' }

function Frame({ preview, values }: { preview?: FormPreview; values?: LoginValues }) {
  return (
    <AuthCard
      title="Вхід"
      description="Увійдіть, щоб продовжити навчання."
      footer={
        <>
          Ще немає облікового запису?{' '}
          <Link href={routes.register} className="font-medium text-primary hover:underline">
            Зареєструватися
          </Link>
        </>
      }
    >
      <LoginForm
        preview={preview}
        defaultValues={values}
        onSubmit={async (v) =>
          preview
            ? { ok: true }
            : simulate(
                v.email.trim().toLowerCase() === 'demo@example.com' && v.password === 'password123'
                  ? ({ ok: true } as const)
                  : ({ ok: false, error: 'invalid-credentials' } as const),
              )
        }
      />
    </AuthCard>
  )
}

export function LoginShowcase() {
  return (
    <>
      <StateColumn
        n={1}
        label="Порожня"
        live
        tip="Для перевірки: demo@example.com і password123. Будь-які інші дані — серверна помилка."
      >
        <ColumnItem>
          <Frame />
        </ColumnItem>
      </StateColumn>
      <StateColumn n={2} label="Помилки валідації">
        <ColumnItem>
          <Frame preview="errors" />
        </ColumnItem>
      </StateColumn>
      <StateColumn n={3} label="Серверна помилка">
        <ColumnItem>
          <Frame preview="server" values={WRONG} />
        </ColumnItem>
      </StateColumn>
      <StateColumn n={4} label="Надсилання">
        <ColumnItem>
          <Frame preview="submitting" values={OK} />
        </ColumnItem>
      </StateColumn>
      <StateColumn n={5} label="Успіх">
        <ColumnItem>
          <Frame preview="success" values={OK} />
        </ColumnItem>
      </StateColumn>
    </>
  )
}
