import type { ReactNode } from 'react'

import { Card } from '@/components/ui/card'
import { cn } from 'cn'

export function AuthCard({
  title,
  description,
  footer,
  children,
  className,
}: {
  title: string
  description: string
  footer: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <Card className={cn('w-full gap-6 rounded-xl p-6 shadow-sm', className)}>
      <div className="flex flex-col gap-1.5">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      {children}
      <p className="text-center text-sm text-muted-foreground">{footer}</p>
    </Card>
  )
}
