'use client'

import { CircleAlert, RotateCw } from 'lucide-react'
import Link from 'next/link'

import { Button } from '@/components/ui/button'
import { routes } from '@/lib/routes'

/** Непередбачена помилка сторінки: замість англійського екрана Next за замовчуванням. */
export function ErrorState({ retry }: { retry: () => void }) {
  return (
    <main className="mx-auto w-full max-w-[1200px] px-6 pt-12 pb-18">
      <div
        role="alert"
        className="flex w-full flex-col items-center gap-5 rounded-xl border border-dashed border-zinc-300 bg-white px-6 py-14 text-center"
      >
        <span
          aria-hidden="true"
          className="flex size-12 items-center justify-center rounded-xl bg-red-50 text-red-700"
        >
          <CircleAlert className="size-6" />
        </span>
        <div className="flex max-w-[440px] flex-col gap-1.5">
          <h2 className="text-lg font-semibold text-balance">Не вдалося завантажити сторінку</h2>
          <p className="text-sm text-pretty text-muted-foreground">
            Сталася помилка на сервері. Спробуйте ще раз або поверніться до каталогу.
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-3">
          <Button type="button" onClick={() => retry()}>
            <RotateCw aria-hidden />
            Спробувати ще раз
          </Button>
          <Button asChild variant="outline">
            <Link href={routes.catalog}>До каталогу</Link>
          </Button>
        </div>
      </div>
    </main>
  )
}
