import { Circle } from 'lucide-react'

import type { QuizTakeQuestion } from '@/components/forms/quiz-take-form'

export function TestPreview({ questions }: { questions: QuizTakeQuestion[] }) {
  return (
    <ol className="m-0 flex list-none flex-col gap-6 p-0">
      {questions.map((question, index) => (
        <li key={question.id} className="flex flex-col gap-3 rounded-xl border p-5 shadow-xs">
          <p className="flex gap-2 font-medium">
            <span className="text-muted-foreground tabular-nums">{index + 1}.</span>
            <span>{question.text}</span>
          </p>
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {question.options.map((option) => (
              <li key={option.id} className="flex items-center gap-2.5 text-sm">
                <Circle aria-hidden="true" className="size-4 shrink-0 text-zinc-400" />
                {option.text}
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ol>
  )
}
