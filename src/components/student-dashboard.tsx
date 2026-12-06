import { BookOpen } from 'lucide-react'

import { ContinueCourseCard } from '@/components/course-card'
import { EmptyState } from '@/components/empty-state'
import type { DashboardCard } from '@/lib/data/mappers'
import { routes } from '@/lib/routes'

export function StudentDashboard({ cards }: { cards: DashboardCard[] }) {
  const isEmpty = cards.length === 0
  return (
    <main className="mx-auto flex w-full max-w-[1200px] flex-col gap-8 px-6 pt-12 pb-20">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">Мої курси</h1>
        <p className="text-base text-muted-foreground">
          {isEmpty
            ? 'Вітаємо! Тут з’являться курси, на які ви запишетеся.'
            : 'Вітаємо! Продовжуйте з того місця, де зупинилися.'}
        </p>
      </div>
      {isEmpty ? (
        <EmptyState
          icon={BookOpen}
          title="Ви ще не записані на жоден курс"
          text="Оберіть курс у каталозі й запишіться — він з’явиться тут разом із вашим прогресом."
          action={{ label: 'Перейти до каталогу', href: routes.catalog }}
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {cards.map(({ courseId, continueHref, ...card }) => (
            <ContinueCourseCard key={courseId} href={continueHref} {...card} />
          ))}
        </div>
      )}
    </main>
  )
}
