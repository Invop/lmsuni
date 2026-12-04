import React from 'react'

import { SiteHeader } from '@/components/site-header/site-header'
import { getCurrentUser } from '@/lib/data/session'

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser()
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader user={user} />
      <div className="flex flex-1 flex-col">{children}</div>
    </div>
  )
}
