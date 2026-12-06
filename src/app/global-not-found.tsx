import './(frontend)/globals.css'

import type { Metadata } from 'next'

import { NOT_FOUND_TITLE, NotFoundMain } from '@/components/not-found-main'
import { SiteShell } from '@/components/site-shell'

import { inter } from './(frontend)/font'

// Кореневих layout-ів два (сайт і адмінка Payload), тож невідомі адреси Next рендерить тут,
// без layout-а: документ, стилі й шрифт — власні. /admin і /api мають свої 404.
export const metadata: Metadata = {
  title: `${NOT_FOUND_TITLE} · LMS`,
  description: 'Навчальна платформа',
}

export default function GlobalNotFound() {
  return (
    <html lang="uk" className={inter.variable}>
      <body className="min-h-dvh">
        <SiteShell>
          <NotFoundMain />
        </SiteShell>
      </body>
    </html>
  )
}
