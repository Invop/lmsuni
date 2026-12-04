'use client'

import Link from 'next/link'

import { AuthCard } from '@/components/auth-card'
import { RegisterForm } from '@/components/forms/register-form'
import type { FormPreview } from '@/components/forms/types'
import { routes } from '@/lib/routes'
import type { RegisterValues } from '@/lib/validation/auth'

import { ColumnItem, StateColumn } from '../_components/state-column'
import { simulate } from '../_lib/demo'

const OK: RegisterValues = {
  name: 'Олена Коваль',
  email: 'olena.koval@example.com',
  password: 'Kvitka-2024',
  confirmPassword: 'Kvitka-2024',
}
const BAD: RegisterValues = {
  name: 'О',
  email: 'olena.koval@',
  password: 'qwerty',
  confirmPassword: 'qwerty1',
}

function Frame({ preview, values }: { preview?: FormPreview; values?: RegisterValues }) {
  return (
    <AuthCard
      title="Реєстрація"
      description="Створіть обліковий запис, щоб записуватися на курси."
      footer={
        <>
          Вже маєте обліковий запис?{' '}
          <Link href={routes.login} className="font-medium text-primary hover:underline">
            Увійти
          </Link>
        </>
      }
    >
      <RegisterForm
        preview={preview}
        defaultValues={values}
        onSubmit={async (v) =>
          preview
            ? { ok: true }
            : simulate(
                v.email.trim().toLowerCase() === 'taken@example.com'
                  ? ({ ok: false, error: 'email-taken' } as const)
                  : ({ ok: true } as const),
              )
        }
      />
    </AuthCard>
  )
}

export function RegisterShowcase() {
  return (
    <>
      <StateColumn
        n={1}
        label="Порожня"
        live
        tip="Спробуйте email taken@example.com — сервер відповість, що його вже зареєстровано."
      >
        <ColumnItem>
          <Frame />
        </ColumnItem>
      </StateColumn>
      <StateColumn n={2} label="Помилки валідації">
        <ColumnItem>
          <Frame preview="errors" values={BAD} />
        </ColumnItem>
      </StateColumn>
      <StateColumn n={3} label="Серверна помилка">
        <ColumnItem>
          <Frame preview="server" values={OK} />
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
