'use client'

import { useRouter } from 'next/navigation'
import { toast } from 'sonner'

import { LoginForm } from '@/components/forms/login-form'
import { loginUser } from '@/lib/api/auth'
import { routes } from '@/lib/routes'

export function LoginPageForm() {
  const router = useRouter()

  return (
    <LoginForm
      onSubmit={async (values) => {
        const result = await loginUser(values)
        if (result.ok) {
          toast.success('Ви увійшли')
          router.push(routes.dashboard)
          router.refresh()
        }
        return result
      }}
    />
  )
}
