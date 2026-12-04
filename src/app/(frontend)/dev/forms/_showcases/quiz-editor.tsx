'use client'

import { useState } from 'react'

import { QuizEditorForm } from '@/components/forms/quiz-editor-form'
import type { FormPreview } from '@/components/forms/types'
import { formatPercent } from '@/lib/format'
import type { QuizInput, QuizOutput } from '@/lib/validation/quiz'

import { ColumnItem, StateColumn } from '../_components/state-column'
import { StaticToast } from '../_components/static-toast'
import { simulate } from '../_lib/demo'

const opts = (...texts: string[]) => texts.map((text) => ({ text }))

const FILLED: QuizInput = {
  passingScore: '70',
  questions: [
    {
      text: 'Яка функція виводить текст на екран?',
      options: opts('input()', 'print()', 'echo()', 'write()'),
      correct: 1,
    },
    { text: 'Який тип має значення 3.14?', options: opts('int', 'float'), correct: 1 },
  ],
}
const BAD: QuizInput = {
  passingScore: '0',
  questions: [
    { text: '', options: opts('print()', ''), correct: null },
    {
      text: 'Як позначається коментар у Python?',
      options: opts('//', '#', '--', '/* */', '%'),
      correct: 1,
    },
  ],
}
const NO_QUESTIONS: QuizInput = { passingScore: '60', questions: [] }

function Frame({
  preview,
  values,
  onSubmit,
}: {
  preview?: FormPreview
  values?: QuizInput
  onSubmit?: (values: QuizOutput) => Promise<{ ok: true }>
}) {
  return (
    <QuizEditorForm
      preview={preview}
      defaultValues={values}
      onSubmit={onSubmit ?? (async () => ({ ok: true }))}
    />
  )
}

const toastText = (count: number, score: number) =>
  `Тест збережено: ${count} пит., прохідний бал ${formatPercent(score)}`

function LiveColumn() {
  const [toast, setToast] = useState<string | null>(null)
  return (
    <ColumnItem>
      <Frame
        onSubmit={async (values) => {
          const result = await simulate({ ok: true } as const)
          setToast(toastText(values.questions.length, values.passingScore))
          return result
        }}
      />
      {toast ? <StaticToast>{toast}</StaticToast> : null}
    </ColumnItem>
  )
}

export function QuizEditorShowcase() {
  return (
    <>
      <StateColumn
        n={1}
        label="Порожня"
        live
        tip="Додавайте й видаляйте питання та варіанти, позначайте правильний — обмеження 2–5 працюють наживо."
      >
        <LiveColumn />
      </StateColumn>
      <StateColumn n={2} label="Помилки валідації">
        <ColumnItem caption="а) Бал 0, порожні поля, правильний не позначено">
          <Frame preview="errors" values={BAD} />
        </ColumnItem>
        <ColumnItem caption="б) Усі питання видалено">
          <Frame preview="errors" values={NO_QUESTIONS} />
        </ColumnItem>
      </StateColumn>
      <StateColumn n={3} label="Серверна помилка">
        <ColumnItem>
          <Frame preview="server" values={FILLED} />
        </ColumnItem>
      </StateColumn>
      <StateColumn n={4} label="Надсилання">
        <ColumnItem>
          <Frame preview="submitting" values={FILLED} />
        </ColumnItem>
      </StateColumn>
      <StateColumn n={5} label="Успіх">
        <ColumnItem>
          <Frame preview="success" values={FILLED} />
          <StaticToast>{toastText(2, 70)}</StaticToast>
        </ColumnItem>
      </StateColumn>
    </>
  )
}
