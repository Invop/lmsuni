'use client'

import { useState } from 'react'

import { CreateCourseForm } from '@/components/forms/create-course-form'
import type { FormPreview } from '@/components/forms/types'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { CourseValues } from '@/lib/validation/course'

import { DialogFrame } from '../_components/dialog-frame'
import { ColumnItem, StateColumn } from '../_components/state-column'
import { StaticToast } from '../_components/static-toast'
import { simulate } from '../_lib/demo'

const DESCRIPTION =
  'Практичний курс для початківців: дослідження користувачів, сценарії, вайрфрейми й тестування прототипів. Наприкінці ви зберете кейс для портфоліо.'
const OK: CourseValues = { title: 'Основи UX-дизайну', description: DESCRIPTION }
const A: CourseValues = {
  title: '   ',
  description: `${DESCRIPTION} `.repeat(16).slice(0, 2014),
}
const B: CourseValues = { title: 'ІТ', description: DESCRIPTION }

function Frame({
  preview,
  values,
  onSubmit,
}: {
  preview?: FormPreview
  values?: CourseValues
  onSubmit?: (values: CourseValues) => Promise<{ ok: true }>
}) {
  return (
    <DialogFrame
      title="Новий курс"
      description="Курс створиться як чернетка. Опублікуєте, коли додасте уроки."
    >
      <CreateCourseForm
        preview={preview}
        defaultValues={values}
        onSubmit={onSubmit ?? (async () => ({ ok: true }))}
      />
    </DialogFrame>
  )
}

function Editor({ title }: { title: string }) {
  return (
    <ColumnItem caption="Діалог закрито, перехід у редактор:">
      <Card className="gap-0 py-0">
        <div className="flex flex-col gap-3 border-b px-5 py-[18px]">
          <p className="font-mono text-xs text-zinc-600">/teach/courses/42</p>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-lg font-semibold tracking-tight">{title}</h3>
            <Badge variant="outline">Чернетка</Badge>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" disabled>
              Опублікувати
            </Button>
            <Button type="button" variant="outline">
              Переглянути як студент
            </Button>
          </div>
        </div>
        <div className="flex flex-col gap-3 px-5 py-3.5">
          <Tabs defaultValue="info">
            <TabsList className="self-start">
              <TabsTrigger value="info">Інформація</TabsTrigger>
              <TabsTrigger value="lessons">Уроки</TabsTrigger>
              <TabsTrigger value="quiz">Тест</TabsTrigger>
              <TabsTrigger value="students">Студенти</TabsTrigger>
            </TabsList>
          </Tabs>
          <p className="text-[13px] text-muted-foreground">
            Далі — додайте перший урок на вкладці «Уроки», тоді стане доступна публікація.
          </p>
        </div>
      </Card>
      <StaticToast>Курс створено як чернетку</StaticToast>
    </ColumnItem>
  )
}

function LiveColumn() {
  const [created, setCreated] = useState<string | null>(null)
  if (created !== null) return <Editor title={created} />
  return (
    <Frame
      onSubmit={async (values) => {
        const result = await simulate({ ok: true } as const)
        setCreated(values.title)
        return result
      }}
    />
  )
}

export function CreateCourseShowcase() {
  return (
    <>
      <StateColumn n={1} label="Порожня" live>
        <LiveColumn />
      </StateColumn>
      <StateColumn n={2} label="Помилки валідації">
        <ColumnItem caption="а) Назва з самих пробілів, опис 2014 символів">
          <Frame preview="errors" values={A} />
        </ColumnItem>
        <ColumnItem caption="б) Назва коротша за 3 символи">
          <Frame preview="errors" values={B} />
        </ColumnItem>
      </StateColumn>
      <StateColumn n={3} label="Серверна помилка">
        <ColumnItem>
          <Frame preview="server" values={OK} />
        </ColumnItem>
      </StateColumn>
      <StateColumn n={4} label="Надсилання">
        <ColumnItem>
          <Frame preview="submitting" values={OK} />
        </ColumnItem>
      </StateColumn>
      <StateColumn n={5} label="Успіх">
        <Editor title={OK.title} />
      </StateColumn>
    </>
  )
}
