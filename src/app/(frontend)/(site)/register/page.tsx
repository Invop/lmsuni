import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'

import { AuthCard } from '@/components/auth-card'
import { getCurrentUser } from '@/lib/data/session'
import { routes } from '@/lib/routes'

import { RegisterPageForm } from './register-page-form'

export const metadata: Metadata = { title: 'Реєстрація' }

export default async function RegisterPage() {
  if (await getCurrentUser()) redirect(routes.dashboard)

  return (
    <main className="flex flex-1 items-start justify-center bg-zinc-50 px-6 py-16">
      <AuthCard
        className="max-w-[420px]"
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
        <RegisterPageForm />
      </AuthCard>
    </main>
  )
}
