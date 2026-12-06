'use client'

import { useActionState, useEffect } from 'react'
import { toast } from 'sonner'

import { FormAlert } from '@/components/forms/form-alert'
import { SubmitButton } from '@/components/forms/submit-button'
import { enrollAction } from '@/lib/actions/learn'

export function EnrollButton({ courseId }: { courseId: number }) {
  const [state, action, pending] = useActionState(enrollAction, null)

  useEffect(() => {
    if (state?.ok) toast.success('Ви записані на курс')
  }, [state])

  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="courseId" value={courseId} />
      <SubmitButton pending={pending} pendingLabel="Записуємо…" className="h-10 w-full">
        Записатися
      </SubmitButton>
      {state && !state.ok && <FormAlert title="Не вдалося записатися. Спробуйте ще раз." />}
    </form>
  )
}
