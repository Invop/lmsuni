'use client'

import { LayoutDashboard, LogOut } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { logoutUser } from '@/lib/api/auth'
import { initials } from '@/lib/format'
import { routes } from '@/lib/routes'

export function UserMenu({ name, email }: { name: string; email: string }) {
  const router = useRouter()

  async function logout() {
    try {
      await logoutUser()
    } catch {
      // The session is the server's concern: the user must never be stuck signed in the UI.
    }
    router.push(routes.catalog)
    router.refresh()
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Меню користувача"
        className="rounded-full outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 data-[state=open]:ring-2 data-[state=open]:ring-primary data-[state=open]:ring-offset-2"
      >
        <Avatar className="size-9">
          <AvatarFallback className="bg-primary/10 text-[13px] font-semibold text-indigo-800">
            {initials(name)}
          </AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <div className="px-2 py-1.5">
          <p className="text-sm font-semibold">{name}</p>
          <p className="text-xs text-muted-foreground">{email}</p>
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href={routes.dashboard}>
            <LayoutDashboard />
            Мій кабінет
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={logout}>
          <LogOut />
          Вийти
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
