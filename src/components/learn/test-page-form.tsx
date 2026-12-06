'use client'

import { QuizTakeForm, type QuizTakeQuestion } from '@/components/forms/quiz-take-form'
import { submitTestAction } from '@/lib/actions/learn'
import { routes } from '@/lib/routes'

export function TestPageForm({
  courseId,
  questions,
  passingScore,
  bestScore,
}: {
  courseId: number
  questions: QuizTakeQuestion[]
  passingScore: number
  bestScore: number | null
}) {
  return (
    <QuizTakeForm
      questions={questions}
      passingScore={passingScore}
      bestScore={bestScore}
      courseHref={routes.course(courseId)}
      onSubmit={(answers) => submitTestAction(courseId, answers)}
    />
  )
}
