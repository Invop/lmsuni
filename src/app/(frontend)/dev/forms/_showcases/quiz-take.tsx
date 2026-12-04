'use client'

import { QuizTakeForm, type QuizTakeQuestion } from '@/components/forms/quiz-take-form'
import type { FormPreview } from '@/components/forms/types'
import { gradeAttempt } from '@/lib/grading'

import { ColumnItem, StateColumn } from '../_components/state-column'
import { simulate } from '../_lib/demo'

const QUESTIONS: { text: string; options: string[] }[] = [
  {
    text: 'Яка функція виводить текст на екран?',
    options: ['input()', 'print()', 'echo()', 'write()'],
  },
  { text: 'Який тип має значення 3.14?', options: ['int', 'float', 'str'] },
  { text: 'Як позначається коментар у Python?', options: ['//', '#', '/* */'] },
  { text: 'Що поверне len("тест")?', options: ['3', '4', '5'] },
  { text: 'Яке ключове слово оголошує функцію?', options: ['func', 'function', 'def'] },
]
const KEY = [1, 1, 1, 1, 2]
const PASSING_SCORE = 60
const BEST_SCORE = 40

const optionId = (i: number, j: number) => `q${i}o${j}`

const QUIZ: QuizTakeQuestion[] = QUESTIONS.map((q, i) => ({
  id: `q${i}`,
  text: q.text,
  options: q.options.map((text, j) => ({ id: optionId(i, j), text })),
}))

// What the server holds: the same questions, with the key.
const GRADABLE = QUESTIONS.map((q, i) => ({
  id: `q${i}`,
  options: q.options.map((_, j) => ({ id: optionId(i, j), isCorrect: j === KEY[i] })),
}))

const answersOf = (picks: (number | null)[]) =>
  picks.map((j, i) => (j === null ? null : optionId(i, j)))

const FULL = answersOf([1, 1, 1, 0, 2])
const PART = answersOf([1, null, 1, null, 2])

const resultOf = (picks: number[]) => {
  const { score, correct, total } = gradeAttempt(
    GRADABLE,
    picks.map((j, i) => ({ questionId: `q${i}`, optionId: optionId(i, j) })),
  )
  return { score, correct, total }
}

function Frame({
  preview,
  answers,
  previewResult,
}: {
  preview?: FormPreview
  answers?: (string | null)[]
  previewResult?: { score: number; correct: number; total: number }
}) {
  return (
    <QuizTakeForm
      questions={QUIZ}
      passingScore={PASSING_SCORE}
      bestScore={BEST_SCORE}
      courseHref="#"
      defaultAnswers={answers}
      preview={preview}
      previewResult={previewResult}
      onSubmit={async (answers) => {
        const { score, correct, total } = gradeAttempt(GRADABLE, answers)
        return simulate({ ok: true, score, correct, total } as const)
      }}
    />
  )
}

export function QuizTakeShowcase() {
  return (
    <>
      <StateColumn
        n={1}
        label="Порожня"
        live
        tip="Повторна спроба: кращий результат студента зараз 40 %. Залиште питання без відповіді й натисніть «Завершити тест»."
      >
        <ColumnItem>
          <Frame />
        </ColumnItem>
      </StateColumn>
      <StateColumn n={2} label="Помилки валідації">
        <ColumnItem>
          <Frame preview="errors" answers={PART} />
        </ColumnItem>
      </StateColumn>
      <StateColumn n={3} label="Серверна помилка">
        <ColumnItem>
          <Frame preview="server" answers={FULL} />
        </ColumnItem>
      </StateColumn>
      <StateColumn n={4} label="Надсилання">
        <ColumnItem>
          <Frame preview="submitting" answers={FULL} />
        </ColumnItem>
      </StateColumn>
      <StateColumn n={5} label="Успіх">
        <ColumnItem caption="а) Складено: 80 % ≥ 60 %">
          <Frame preview="success" previewResult={{ score: 80, correct: 4, total: 5 }} />
        </ColumnItem>
        <ColumnItem caption="б) Не складено: кращий результат 40 %">
          <Frame preview="success" previewResult={resultOf([0, 1, 0, 0, 1])} />
        </ColumnItem>
      </StateColumn>
    </>
  )
}
