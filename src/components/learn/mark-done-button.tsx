'use client'

import { Circle, CircleCheck, LoaderCircle } from 'lucide-react'
import { useActionState } from 'react'

import { Button } from '@/components/ui/button'
import { setLessonDoneAction } from '@/lib/actions/learn'
import { cn } from 'cn'

export function MarkDoneButton({ lessonId, done }: { lessonId: number; done: boolean }) {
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
      {state && !state.ok && (
        <p role="alert" className="text-[13px] font-medium text-destructive">
          Не вдалося зберегти позначку. Спробуйте ще раз.
        </p>
      )}
    </form>
  )
}
