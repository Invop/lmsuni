import { LoaderCircle } from 'lucide-react'
import type { ReactNode } from 'react'

import { Button } from '@/components/ui/button'

export function SubmitButton({
  pending,
  pendingLabel,
  children,
  className,
}: {
  pending: boolean
  pendingLabel: string
  children: ReactNode
  className?: string
}) {
  return (
    <Button type="submit" disabled={pending} className={className ?? 'w-full'}>
      {pending ? (
        <>
          <LoaderCircle className="animate-spin" aria-hidden />
          {pendingLabel}
        </>
      ) : (
        children
      )}
    </Button>
  )
}
