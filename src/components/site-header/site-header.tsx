import { GraduationCap } from 'lucide-react'
import Link from 'next/link'

import { isStaff } from '@/access'
import { Button } from '@/components/ui/button'
import { routes } from '@/lib/routes'
import type { User } from '@/payload-types'

import { CreateCourseButton } from './create-course-button'
import { HeaderNav } from './header-nav'
import { UserMenu } from './user-menu'

export function SiteHeader({ user }: { user: Pick<User, 'name' | 'email' | 'role'> | null }) {
  return (
    <header className="relative z-20 border-b bg-white">
      <div className="mx-auto flex h-[63px] w-full max-w-[1200px] items-center gap-8 px-6">
        <Link href={routes.catalog} className="flex items-center gap-2.5">
          <span
            aria-hidden
            className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground"
          >
            <GraduationCap size={20} />
          </span>
          <span className="text-lg font-bold tracking-tight">LMS</span>
        </Link>
        <HeaderNav signedIn={user !== null} />
        <div className="ml-auto flex items-center gap-3">
          {user ? (
            <>
              {isStaff(user) && <CreateCourseButton />}
              <UserMenu name={user.name} email={user.email} />
            </>
          ) : (
            <>
              <Button asChild variant="outline">
                <Link href={routes.login}>Увійти</Link>
              </Button>
              <Button asChild>
                <Link href={routes.register}>Зареєструватися</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
