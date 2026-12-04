'use client'

import { useEffect, useState } from 'react'

import { CourseInfoForm } from '@/components/forms/course-info-form'
import type { FormPreview } from '@/components/forms/types'
import type { CourseValues } from '@/lib/validation/course'

import { ColumnItem, StateColumn } from '../_components/state-column'
import { StaticToast } from '../_components/static-toast'
import { simulate } from '../_lib/demo'

const BASE: CourseValues = {
  title: 'Python для початківців',
  description:
    'Вивчите синтаксис Python, списки й словники, напишете перші скрипти для обробки таблиць. Попередній досвід програмування не потрібен.',
}
const EDITED: CourseValues = { ...BASE, title: 'Python для початківців: перші кроки' }
const A: CourseValues = {
  title: '',
  description: `${BASE.description} `.repeat(16).slice(0, 2050),
}
const B: CourseValues = { ...BASE, title: 'Ок' }

const TOAST_MS = 3000

function Frame({
  preview,
  values,
  saved,
}: {
  preview?: FormPreview
  values: CourseValues
  saved?: CourseValues
}) {
  return (
    <CourseInfoForm
      preview={preview}
      defaultValues={values}
      savedValues={saved}
      onSubmit={async () => ({ ok: true })}
    />
  )
}

function LiveColumn() {
  const [toast, setToast] = useState(false)

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(false), TOAST_MS)
    return () => clearTimeout(timer)
  }, [toast])

  return (
    <ColumnItem>
      <CourseInfoForm
        defaultValues={BASE}
        onSubmit={async () => {
          const result = await simulate({ ok: true } as const)
          setToast(true)
          return result
        }}
      />
      {toast ? <StaticToast>Інформацію курсу оновлено</StaticToast> : null}
    </ColumnItem>
  )
}

export function CourseInfoShowcase() {
  return (
    <>
      <StateColumn
        n={1}
        label="Порожня (без змін)"
        live
        tip="Форма заповнена збереженими даними. Змініть назву — «Зберегти» стане активною."
      >
        <LiveColumn />
      </StateColumn>
      <StateColumn n={2} label="Помилки валідації">
        <ColumnItem caption="а) Назву стерто, опис 2050 символів">
          <Frame preview="errors" values={A} saved={BASE} />
        </ColumnItem>
        <ColumnItem caption="б) Назва коротша за 3 символи">
          <Frame preview="errors" values={B} saved={BASE} />
        </ColumnItem>
      </StateColumn>
      <StateColumn n={3} label="Серверна помилка">
        <ColumnItem>
          <Frame preview="server" values={EDITED} saved={BASE} />
        </ColumnItem>
      </StateColumn>
      <StateColumn n={4} label="Надсилання">
        <ColumnItem>
          <Frame preview="submitting" values={EDITED} saved={BASE} />
        </ColumnItem>
      </StateColumn>
      <StateColumn n={5} label="Успіх">
        <ColumnItem>
          <Frame preview="success" values={EDITED} />
          <StaticToast>Інформацію курсу оновлено</StaticToast>
        </ColumnItem>
      </StateColumn>
    </>
  )
}
