'use client'

import { Circle, CircleCheck, LoaderCircle, RotateCw } from 'lucide-react'
import { catchError, type ErrorInfo } from 'next/error'
import { useActionState } from 'react'

import { Button } from '@/components/ui/button'
import { setLessonDoneAction } from '@/lib/actions/learn'
import { cn } from 'cn'

type MarkDoneProps = { lessonId: number; done: boolean }

const FAILED = 'Не вдалося зберегти позначку. Спробуйте ще раз.'

function FailedLine() {
  return (
    <p role="alert" className="text-[13px] font-medium text-destructive">
      {FAILED}
    </p>
  )
}

// A rejected action (offline, dropped connection, server error) is thrown during render.
function MarkDoneFailed(_props: Record<string, unknown>, { retry }: ErrorInfo) {
  return (
    <div className="flex flex-col items-start gap-2">
      <FailedLine />
      <Button type="button" variant="outline" size="sm" onClick={() => retry()}>
        <RotateCw aria-hidden="true" />
        Спробувати ще раз
      </Button>
    </div>
  )
}

const MarkDoneBoundary = catchError(MarkDoneFailed)

export function MarkDoneButton(props: MarkDoneProps) {
  return (
    <MarkDoneBoundary>
      <MarkDoneForm {...props} />
    </MarkDoneBoundary>
  )
}

function MarkDoneForm({ lessonId, done }: MarkDoneProps) {
  const [state, action, pending] = useActionState(setLessonDoneAction, null)
  const Icon = pending ? LoaderCircle : done ? CircleCheck : Circle

  return (
    <form action={action} className="flex flex-col gap-2">
      <input type="hidden" name="lessonId" value={lessonId} />
      <input type="hidden" name="done" value={String(!done)} />
      <Button
        type="submit"
        variant="outline"
        aria-pressed={done}
        disabled={pending}
        className={cn(done && 'border-primary bg-primary/5 text-primary')}
      >
        <Icon aria-hidden="true" className={cn(pending && 'animate-spin')} />
        Позначити пройденим
      </Button>
      {state && !state.ok && <FailedLine />}
    </form>
  )
}
