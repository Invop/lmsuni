import type { LucideIcon } from 'lucide-react'
import Link from 'next/link'

import { Button } from '@/components/ui/button'

export function EmptyState({
  icon: Icon,
  title,
  text,
  action,
  variant = 'primary',
}: {
  icon: LucideIcon
  title: string
  text: string
  action?: { label: string; href: string }
  variant?: 'primary' | 'outline'
}) {
  return (
    <div className="flex w-full flex-col items-center gap-5 rounded-xl border border-dashed border-zinc-300 bg-white px-6 py-14 text-center">
      <span
        aria-hidden="true"
        className="flex size-12 items-center justify-center rounded-xl bg-muted text-zinc-600"
      >
        <Icon className="size-6" />
      </span>
      <div className="flex max-w-[440px] flex-col gap-1.5">
        <h2 className="text-lg font-semibold text-balance">{title}</h2>
        <p className="text-sm text-pretty text-muted-foreground">{text}</p>
      </div>
      {action && (
        <Button asChild variant={variant === 'outline' ? 'outline' : 'default'}>
          <Link href={action.href}>{action.label}</Link>
        </Button>
      )}
    </div>
  )
}
