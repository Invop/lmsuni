import Link from 'next/link'

import { Button } from '@/components/ui/button'

// Тимчасова сторінка. Екрани LMS зʼявляться за кроками з docs/design-prompt.md.
export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-2xl flex-col justify-center gap-6 px-6 py-16">
      <h1 className="text-3xl font-semibold tracking-tight">LMS</h1>
      <p className="text-muted-foreground">
        Каркас проєкту: Next.js, Payload CMS, Tailwind CSS, shadcn/ui. Екрани ще в роботі.
      </p>
      <div className="flex flex-wrap gap-3">
        <Button asChild>
          <Link href="/admin">Адмінка Payload</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/api/courses">API курсів</Link>
        </Button>
      </div>
    </main>
  )
}
