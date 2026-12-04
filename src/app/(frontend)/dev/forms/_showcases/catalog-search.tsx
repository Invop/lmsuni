'use client'

import { Lock, SearchX } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'

import { CatalogSearchField } from '@/components/forms/catalog-search-field'
import { FormAlert } from '@/components/forms/form-alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { filterByTitle } from '@/lib/catalog'
import { COURSE_FORMS, LESSON_FORMS, countUk } from '@/lib/format'
import { routes } from '@/lib/routes'

import { ColumnItem, StateColumn } from '../_components/state-column'
import { highlightMatch } from '../_lib/highlight'

const COURSES = [
  { title: 'Python для початківців', teacher: 'Андрій Мельник', lessons: 8, hasQuiz: true },
  { title: 'Аналіз даних з Python і pandas', teacher: 'Ірина Бондар', lessons: 10, hasQuiz: true },
  { title: 'Основи UX-дизайну', teacher: 'Марта Литвин', lessons: 7, hasQuiz: false },
  { title: 'Вебверстка: HTML і CSS з нуля', teacher: 'Олег Савчук', lessons: 12, hasQuiz: true },
  { title: 'JavaScript: перші кроки', teacher: 'Олег Савчук', lessons: 9, hasQuiz: true },
  { title: 'SQL для аналітиків', teacher: 'Ірина Бондар', lessons: 6, hasQuiz: true },
  { title: 'Ділова українська мова', teacher: 'Наталія Гнатюк', lessons: 8, hasQuiz: false },
  { title: 'Англійська для ІТ: рівень B1', teacher: 'Софія Кравець', lessons: 14, hasQuiz: true },
  { title: 'Фінансова грамотність', teacher: 'Тарас Ковальчук', lessons: 5, hasQuiz: false },
  { title: 'Управління проєктами в Agile', teacher: 'Дмитро Шевчук', lessons: 7, hasQuiz: true },
  { title: 'Фотографія на смартфон', teacher: 'Юлія Романенко', lessons: 6, hasQuiz: false },
  { title: 'Основи кібербезпеки', teacher: 'Андрій Мельник', lessons: 8, hasQuiz: true },
]

const LONG_QUERY =
  'Шукаю курс з аналізу даних, де пояснюють pandas, візуалізацію в matplotlib і базову статистику для роботи'
const SEARCH_MS = 500
const SHOWN_ROWS = 4

function UrlBar({ applied }: { applied: string }) {
  const url = applied ? `${routes.catalog}?q=${applied}&page=1` : routes.catalog
  return (
    <div className="flex h-[30px] items-center gap-2 overflow-hidden rounded-md bg-zinc-100 px-2.5 font-mono text-xs whitespace-nowrap text-zinc-700">
      <Lock className="size-3 flex-none text-muted-foreground" aria-hidden />
      <span className="overflow-hidden text-ellipsis">{url}</span>
    </div>
  )
}

function ResultRows({ applied, onReset }: { applied: string; onReset: () => void }) {
  const found = filterByTitle(COURSES, applied)
  const n = found.length

  if (n === 0) {
    return (
      <div className="flex flex-col items-center gap-2.5 rounded-[10px] border border-dashed border-zinc-300 px-4 py-6 text-center">
        <SearchX className="size-[22px] text-muted-foreground" aria-hidden />
        <p className="text-sm font-semibold">Нічого не знайдено за запитом «{applied}»</p>
        <p className="text-[13px] text-muted-foreground">
          Перевірте написання або спробуйте коротший запит — пошук іде за назвою курсу.
        </p>
        <Button type="button" variant="outline" size="sm" onClick={onReset}>
          Скинути пошук
        </Button>
      </div>
    )
  }

  return (
    <>
      <p className="text-sm text-zinc-700">
        {applied
          ? `Знайдено ${countUk(n, COURSE_FORMS)} за запитом «${applied}»`
          : `${countUk(n, COURSE_FORMS)} у каталозі`}
      </p>
      {found.slice(0, SHOWN_ROWS).map((course) => {
        const { pre, hit, post } = highlightMatch(course.title, applied)
        return (
          <div
            key={course.title}
            className="flex flex-col gap-1.5 rounded-[10px] border px-3.5 py-3"
          >
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm leading-snug font-semibold">
                {pre}
                {hit ? <mark className="rounded-sm bg-indigo-100 text-inherit">{hit}</mark> : null}
                {post}
              </p>
              {course.hasQuiz ? <Badge variant="outline">Тест</Badge> : null}
            </div>
            <p className="text-[13px] text-muted-foreground">
              {course.teacher} · {countUk(course.lessons, LESSON_FORMS)}
            </p>
          </div>
        )
      })}
      {n > SHOWN_ROWS ? (
        <p className="text-[13px] text-muted-foreground">
          І ще {n - SHOWN_ROWS} — у повній сітці по 12 на сторінку
        </p>
      ) : null}
    </>
  )
}

function SkeletonRows() {
  return (
    <>
      <Skeleton className="h-3.5 w-[55%]" />
      {['80%', '65%', '72%'].map((width) => (
        <div key={width} className="flex flex-col gap-2 rounded-[10px] border px-3.5 py-3">
          <Skeleton className="h-3.5" style={{ width }} />
          <Skeleton className="h-3 w-[45%]" />
        </div>
      ))}
    </>
  )
}

function SearchCard({
  query,
  applied,
  pending = false,
  server = false,
  onSearch,
  onReset,
  children,
}: {
  /** The query shown in the field. */
  query: string
  /** The query the results and the URL bar reflect. */
  applied: string
  pending?: boolean
  server?: boolean
  onSearch?: (query: string) => void
  onReset?: () => void
  children?: ReactNode
}) {
  return (
    <Card className="gap-3.5 p-4">
      <UrlBar applied={applied} />
      {children ?? (
        <CatalogSearchField value={query} onSearch={onSearch ?? (() => {})} pending={pending} />
      )}
      <div aria-live="polite" className="flex flex-col gap-2.5">
        {server ? (
          <FormAlert
            title="Не вдалося завантажити курси"
            description="Сервер тимчасово недоступний. Запит у полі збережено."
            action={
              <Button type="button" variant="outline" size="sm">
                Спробувати ще раз
              </Button>
            }
          />
        ) : pending ? (
          <SkeletonRows />
        ) : (
          <ResultRows applied={applied} onReset={onReset ?? (() => {})} />
        )}
      </div>
    </Card>
  )
}

/** Types `text` into the field once on mount, so the validation error shows like in the design. */
function TypedOnMount({ text, children }: { text: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const input = ref.current?.querySelector('input')
    if (!input) return
    // React tracks the value itself; the native setter plus an input event reaches onChange.
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input, text)
    input.dispatchEvent(new Event('input', { bubbles: true }))
  }, [text])
  return <div ref={ref}>{children}</div>
}

function LiveColumn() {
  const [applied, setApplied] = useState('')
  const [pending, setPending] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => () => clearTimeout(timer.current), [])

  const search = (query: string) => {
    clearTimeout(timer.current)
    setPending(true)
    timer.current = setTimeout(() => {
      setApplied(query)
      setPending(false)
    }, SEARCH_MS)
  }
  const reset = () => {
    clearTimeout(timer.current)
    setPending(false)
    setApplied('')
  }

  return (
    <SearchCard
      query={applied}
      applied={applied}
      pending={pending}
      onSearch={search}
      onReset={reset}
    />
  )
}

export function CatalogSearchShowcase() {
  return (
    <>
      <StateColumn
        n={1}
        label="Порожня"
        live
        tip="Введіть «python», «ОСНОВИ» або «блокчейн» — результат з’явиться через 300 мс після паузи."
      >
        <ColumnItem>
          <LiveColumn />
        </ColumnItem>
      </StateColumn>
      <StateColumn n={2} label="Помилки валідації">
        <ColumnItem>
          <SearchCard query="" applied="">
            <TypedOnMount text={LONG_QUERY}>
              <CatalogSearchField value="" onSearch={() => {}} />
            </TypedOnMount>
          </SearchCard>
        </ColumnItem>
      </StateColumn>
      <StateColumn n={3} label="Серверна помилка">
        <ColumnItem>
          <SearchCard query="дизайн" applied="дизайн" server />
        </ColumnItem>
      </StateColumn>
      <StateColumn n={4} label="Надсилання">
        <ColumnItem>
          <SearchCard query="pyth" applied="pyth" pending />
        </ColumnItem>
      </StateColumn>
      <StateColumn n={5} label="Успіх">
        <ColumnItem caption="а) Є збіги: регістр не має значення">
          <SearchCard query="PYTHON" applied="PYTHON" />
        </ColumnItem>
        <ColumnItem caption="б) Немає збігів">
          <SearchCard query="блокчейн" applied="блокчейн" />
        </ColumnItem>
      </StateColumn>
    </>
  )
}
