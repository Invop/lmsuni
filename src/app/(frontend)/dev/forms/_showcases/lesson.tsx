'use client'

import { GripVertical } from 'lucide-react'
import { useState } from 'react'

import { LessonForm } from '@/components/forms/lesson-form'
import type { FormPreview } from '@/components/forms/types'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import type { LessonValues } from '@/lib/validation/lesson'

import { SheetFrame } from '../_components/sheet-frame'
import { ColumnItem, StateColumn } from '../_components/state-column'
import { StaticToast } from '../_components/static-toast'
import { simulate } from '../_lib/demo'

const BLANK: LessonValues = {
  title: '',
  type: 'text',
  body: '',
  videoUrl: '',
  videoDescription: '',
}
const TEXT_OK: LessonValues = {
  ...BLANK,
  title: 'Робота з файлами CSV',
  body: 'Модуль csv входить до стандартної бібліотеки Python. Щоб прочитати таблицю, відкрийте файл через open() і передайте його в csv.reader(). Кожен рядок файлу стане списком значень.',
}
const VIDEO_OK: LessonValues = {
  ...BLANK,
  title: 'Читаємо CSV за допомогою pandas',
  type: 'video',
  videoUrl: 'https://www.youtube.com/watch?v=kqtD5dpn9C8',
  videoDescription: 'Повторіть приклад із відео на файлі sales.csv з матеріалів курсу.',
}
const ERR_B: LessonValues = { ...BLANK, title: VIDEO_OK.title, type: 'video' }
const ERR_C: LessonValues = {
  ...ERR_B,
  videoUrl: 'https://drive.google.com/file/d/1aB3xYz/view',
}

const BASE_LESSONS = [
  { title: 'Встановлення Python і перший запуск', type: 'Відео' },
  { title: 'Змінні й типи даних', type: 'Текст' },
  { title: 'Умови та цикли', type: 'Текст' },
  { title: 'Списки й словники', type: 'Відео' },
  { title: 'Функції', type: 'Текст' },
]

function Frame({
  preview,
  values,
  onSubmit,
}: {
  preview?: FormPreview
  values?: LessonValues
  onSubmit?: (values: LessonValues) => Promise<{ ok: true }>
}) {
  return (
    <SheetFrame
      title="Новий урок"
      description="Урок з'явиться в кінці списку. Порядок можна змінити перетягуванням."
    >
      <LessonForm
        preview={preview}
        defaultValues={values}
        onSubmit={onSubmit ?? (async () => ({ ok: true }))}
      />
    </SheetFrame>
  )
}

function Added({ lesson }: { lesson: LessonValues }) {
  const lessons = [
    ...BASE_LESSONS,
    { title: lesson.title.trim(), type: lesson.type === 'text' ? 'Текст' : 'Відео', isNew: true },
  ]
  return (
    <ColumnItem caption="Sheet закрито, урок додано в кінець списку:">
      <Card className="gap-0 py-0">
        <div className="flex items-center justify-between gap-2 border-b px-4 py-3">
          <p className="text-[15px] font-semibold">Уроки · {lessons.length}</p>
          <Button type="button" variant="outline" size="sm">
            Додати урок
          </Button>
        </div>
        <ol className="flex flex-col p-1.5">
          {lessons.map((l, i) => (
            <li
              key={l.title}
              className={cn(
                'flex items-center gap-2.5 rounded-lg px-2.5 py-2',
                'isNew' in l && 'bg-primary/5',
              )}
            >
              <GripVertical className="size-4 flex-none text-zinc-400" aria-hidden />
              <span className="w-4 flex-none text-[13px] text-muted-foreground tabular-nums">
                {i + 1}
              </span>
              <span className="min-w-0 flex-1 truncate text-sm font-medium">{l.title}</span>
              {'isNew' in l ? <Badge className="bg-primary/10 text-primary">Новий</Badge> : null}
              <Badge variant="outline" className="text-zinc-600">
                {l.type}
              </Badge>
            </li>
          ))}
        </ol>
      </Card>
      <StaticToast>Урок додано в кінець списку</StaticToast>
    </ColumnItem>
  )
}

function LiveColumn() {
  const [added, setAdded] = useState<LessonValues | null>(null)
  if (added) return <Added lesson={added} />
  return (
    <Frame
      onSubmit={async (values) => {
        const result = await simulate({ ok: true } as const)
        setAdded(values)
        return result
      }}
    />
  )
}

export function LessonShowcase() {
  return (
    <>
      <StateColumn
        n={1}
        label="Порожня"
        live
        tip="Перемкніть тип на «Відео» і вставте посилання YouTube або Vimeo — під полем з’явиться прев’ю."
      >
        <LiveColumn />
      </StateColumn>
      <StateColumn n={2} label="Помилки валідації">
        <ColumnItem caption="а) Текст: порожні назва й вміст">
          <Frame preview="errors" values={BLANK} />
        </ColumnItem>
        <ColumnItem caption="б) Відео: посилання не вказано">
          <Frame preview="errors" values={ERR_B} />
        </ColumnItem>
        <ColumnItem caption="в) Відео: посилання не з YouTube чи Vimeo">
          <Frame preview="errors" values={ERR_C} />
        </ColumnItem>
      </StateColumn>
      <StateColumn n={3} label="Серверна помилка">
        <ColumnItem>
          <Frame preview="server" values={TEXT_OK} />
        </ColumnItem>
      </StateColumn>
      <StateColumn n={4} label="Надсилання">
        <ColumnItem>
          <Frame preview="submitting" values={VIDEO_OK} />
        </ColumnItem>
      </StateColumn>
      <StateColumn n={5} label="Успіх">
        <Added lesson={VIDEO_OK} />
      </StateColumn>
    </>
  )
}
