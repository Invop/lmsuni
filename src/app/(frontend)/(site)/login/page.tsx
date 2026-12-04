import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'

import { AuthCard } from '@/components/auth-card'
import { getCurrentUser } from '@/lib/data/session'
import { routes } from '@/lib/routes'

import { LoginPageForm } from './login-page-form'

export const metadata: Metadata = { title: 'Вхід' }

export default async function LoginPage() {
  if (await getCurrentUser()) redirect(routes.dashboard)

  return (
    <main className="flex flex-1 items-start justify-center bg-zinc-50 px-6 pt-24 pb-16">
      <AuthCard
        className="max-w-[400px]"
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
        <LoginPageForm />
      </AuthCard>
    </main>
  )
}
