'use client'

import { cn } from 'cn'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

import { routes } from '@/lib/routes'

function isActive(pathname: string, base: string) {
  return pathname === base || pathname.startsWith(`${base}/`)
}

export function HeaderNav({ signedIn }: { signedIn: boolean }) {
  const pathname = usePathname()
  const items = [
    { href: routes.catalog, label: 'Каталог' },
    ...(signedIn ? [{ href: routes.dashboard, label: 'Мій кабінет' }] : []),
  ]
  return (
    <nav aria-label="Основна навігація" className="hidden gap-1 sm:flex">
      {items.map(({ href, label }) => {
        const active = isActive(pathname, href)
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'inline-flex h-9 items-center rounded-md px-3 text-sm font-medium',
              active ? 'bg-muted text-foreground' : 'text-zinc-600 hover:text-foreground',
            )}
          >
            {label}
          </Link>
        )
      })}
    </nav>
  )
}
