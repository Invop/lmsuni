'use client'

import { RotateCw } from 'lucide-react'
import { catchError, type ErrorInfo } from 'next/error'
import { useActionState, useEffect, useRef, type ReactNode } from 'react'
import { toast } from 'sonner'

import { FormAlert } from '@/components/forms/form-alert'
import { SubmitButton } from '@/components/forms/submit-button'
import { Button } from '@/components/ui/button'
import { enrollAction } from '@/lib/actions/learn'

type EnrollPanelProps = { courseId: number; enrolled: boolean; children: ReactNode }

const INVITE = 'Запишіться, щоб відкрити уроки й зберігати прогрес.'
const FAILED = 'Не вдалося записатися. Спробуйте ще раз.'

// A rejected action (offline, dropped connection, server error) is thrown during render.
function EnrollFailed(_props: Record<string, unknown>, { retry }: ErrorInfo) {
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-zinc-600">{INVITE}</p>
      <FormAlert
        title={FAILED}
        action={
          <Button type="button" variant="outline" size="sm" onClick={() => retry()}>
            <RotateCw aria-hidden="true" />
            Спробувати ще раз
          </Button>
        }
      />
    </div>
  )
}

const EnrollBoundary = catchError(EnrollFailed)

/**
 * The student and enrolled states of the course aside. One instance survives the
 * student → enrolled swap that `refresh()` commits together with the action result,
 * so the success toast fires after the enrolled block (`children`) is on screen.
 */
export function EnrollPanel(props: EnrollPanelProps) {
  return (
    <EnrollBoundary>
      <EnrollSwitch {...props} />
    </EnrollBoundary>
  )
}

function EnrollSwitch({ courseId, enrolled, children }: EnrollPanelProps) {
  const [state, action, pending] = useActionState(enrollAction, null)
  const toasted = useRef<typeof state>(null)

  useEffect(() => {
    // Once per result, even when effects run again (strict mode).
    if (!state?.ok || toasted.current === state) return
    toasted.current = state
    toast.success('Ви записані на курс')
  }, [state])

  if (enrolled) return children
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-zinc-600">{INVITE}</p>
      <form action={action} className="flex flex-col gap-3">
        <input type="hidden" name="courseId" value={courseId} />
        <SubmitButton pending={pending} pendingLabel="Записуємо…" className="h-10 w-full">
          Записатися
        </SubmitButton>
        {state && !state.ok && <FormAlert title={FAILED} />}
      </form>
    </div>
  )
}
