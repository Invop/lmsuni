import { GraduationCap, LoaderCircle } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

import { FORMS } from './_lib/registry'

export const metadata: Metadata = { title: 'Форми', robots: { index: false } }

const STATES = [
  {
    title: 'Порожня',
    text: 'Початковий вигляд: поля порожні або зі значеннями за замовчуванням. У цій колонці форма жива.',
  },
  {
    title: 'Помилки валідації',
    text: 'Правила zod на клієнті. Текст — під своїм полем, підпис і рамка поля червоні. Якщо правила не вміщуються в один знімок, показано варіанти а/б/в.',
  },
  {
    title: 'Серверна помилка',
    text: 'Відповідь API Payload. Введені дані лишаються, повідомлення стоїть там, де його задано в ТЗ.',
  },
  {
    title: 'Надсилання',
    text: 'Кнопка неактивна, у ній спінер і назва дії в процесі. Повторне надсилання неможливе.',
  },
  {
    title: 'Успіх',
    text: 'Що бачить користувач одразу після відповіді сервера і куди переходить далі.',
  },
]

const SWATCHES = [
  { name: '--primary', note: '#4F46E5 · індиго', className: 'bg-primary' },
  { name: '--foreground', note: '#09090B · zinc-950', className: 'bg-foreground' },
  { name: '--muted-foreground', note: '#71717A · zinc-500', className: 'bg-muted-foreground' },
  { name: '--border', note: '#E4E4E7 · zinc-200', className: 'bg-border' },
  { name: '--muted', note: '#F4F4F5 · zinc-100', className: 'bg-muted' },
  { name: '--destructive', note: '#DC2626 · red-600', className: 'bg-destructive' },
]

const STATUSES = [
  { label: 'Чернетка', note: 'Курс · outline', variant: 'outline' },
  { label: 'Опубліковано', note: 'Курс · зелений', variant: 'success' },
  { label: 'Складено', note: 'Тест · зелений', variant: 'success' },
  { label: 'Не складено', note: 'Тест · destructive', variant: 'destructive' },
] as const

const H2 = 'text-xl font-semibold tracking-tight'
const NOTE = 'text-[13px] text-muted-foreground'

export default function DevFormsPage() {
  return (
    <main className="min-h-dvh bg-zinc-50 px-8 pt-14 pb-20 text-foreground">
      <div className="mx-auto flex max-w-[1280px] flex-col gap-14">
        <header className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <GraduationCap className="size-[18px]" aria-hidden />
            </span>
            <span className="text-[15px] font-semibold">LMS</span>
            <span className="rounded-md border bg-card px-2 py-0.5 font-mono text-[13px] text-zinc-600">
              /dev/forms
            </span>
            <Badge variant="outline">Крок 1 з 4</Badge>
          </div>
          <h1 className="text-[44px] leading-[1.1] font-bold tracking-tight">Форми платформи</h1>
          <p className="max-w-[780px] text-[17px] leading-relaxed text-zinc-600">
            Вісім форм — окремі компоненти на react-hook-form + zod у shadcn{' '}
            <span className="font-mono text-[15px]">Form</span>. Кожну показано в п&apos;яти станах,
            а під станами — таблиця правил валідації з точним текстом кожної помилки. Перша колонка
            жива: заповніть форму й надішліть, щоб пройти валідацію, надсилання та успіх.
          </p>
        </header>

        <section className="flex flex-col gap-5">
          <h2 className={H2}>П&apos;ять станів кожної форми</h2>
          <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(220px,1fr))]">
            {STATES.map((state, i) => (
              <Card key={state.title} className="gap-2.5 p-5">
                <span className="inline-flex size-6 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                  {i + 1}
                </span>
                <p className="font-semibold">{state.title}</p>
                <p className={NOTE}>{state.text}</p>
              </Card>
            ))}
          </div>
        </section>

        <section className="flex flex-col gap-5">
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <h2 className={H2}>Форми</h2>
            <p className={NOTE}>Натисніть картку, щоб відкрити форму в усіх станах</p>
          </div>
          <div className="grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(280px,1fr))]">
            {FORMS.map((entry) => (
              <Link
                key={entry.slug}
                href={`/dev/forms/${entry.slug}`}
                className="group rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <Card className="h-full gap-2.5 p-5 transition-colors group-hover:ring-indigo-300">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="outline" className="font-mono">
                      {entry.code}
                    </Badge>
                    <span className="font-mono text-xs text-zinc-600">{entry.where}</span>
                  </div>
                  <p className="text-[17px] font-semibold">{entry.title}</p>
                  <p className={NOTE}>{entry.fields}</p>
                  <p className="font-mono text-xs text-primary">{entry.signature}</p>
                </Card>
              </Link>
            ))}
          </div>
        </section>

        <section className="flex flex-col gap-5">
          <h2 className={H2}>Основа: zinc + індиго, лише світла тема</h2>
          <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(340px,1fr))]">
            <Card className="gap-4 p-6">
              <p className="font-semibold">
                Кольори з <span className="font-mono text-sm">:root</span>
              </p>
              <div className="grid grid-cols-2 gap-3.5">
                {SWATCHES.map((swatch) => (
                  <div key={swatch.name} className="flex items-center gap-2.5">
                    <span
                      className={cn('size-9 flex-none rounded-lg border', swatch.className)}
                      aria-hidden
                    />
                    <div>
                      <p className="font-mono text-xs">{swatch.name}</p>
                      <p className={NOTE}>{swatch.note}</p>
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="gap-4 p-6">
              <p className="font-semibold">Статуси — сталі кольори</p>
              <div className="grid grid-cols-2 gap-4">
                {STATUSES.map((status) => (
                  <div key={status.label} className="flex flex-col items-start gap-1.5">
                    <Badge variant={status.variant}>{status.label}</Badge>
                    <p className={NOTE}>{status.note}</p>
                  </div>
                ))}
              </div>
              <p className={cn(NOTE, 'border-t pt-3.5')}>
                Зелений бейдж: текст #166534 на #DCFCE7. Усі пари тексту й фону — не нижче 4.5:1.
              </p>
            </Card>

            <Card className="gap-4 p-6">
              <p className="font-semibold">Кнопки й поля</p>
              <div className="flex flex-wrap gap-2">
                <Button type="button">Основна</Button>
                <Button type="button" variant="outline">
                  Обведена
                </Button>
                <Button type="button" variant="ghost">
                  Без фону
                </Button>
                <Button type="button" disabled>
                  <LoaderCircle className="animate-spin" aria-hidden />
                  Надсилання…
                </Button>
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="demo-ok">Поле</Label>
                <Input id="demo-ok" placeholder="Підказка в полі" />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="demo-err" className="text-destructive">
                  Поле з помилкою
                </Label>
                <Input id="demo-err" aria-invalid="true" defaultValue="ab" readOnly />
                <p className="text-[13px] font-medium text-destructive">
                  Текст помилки під своїм полем
                </p>
              </div>
            </Card>
          </div>
        </section>
      </div>
    </main>
  )
}
