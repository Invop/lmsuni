'use client'

import { useRouter } from 'next/navigation'
import { toast } from 'sonner'

import { RegisterForm } from '@/components/forms/register-form'
import { registerUser } from '@/lib/api/auth'
import { routes } from '@/lib/routes'

export function RegisterPageForm() {
  const router = useRouter()

  return (
    <RegisterForm
      onSubmit={async (values) => {
        const result = await registerUser(values)
        if (result.ok) {
          toast.success('Обліковий запис створено')
          if (result.loggedIn) {
            router.push(routes.dashboard)
            router.refresh()
          } else {
            router.push(routes.login)
          }
        }
        return result
      }}
    />
  )
}
