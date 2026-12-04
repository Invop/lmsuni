type Id = number | string

export type GradableQuestion = {
  id?: Id | null
  options?: { id?: Id | null; isCorrect?: boolean | null }[] | null
}

export type AttemptAnswer = {
  questionId?: Id | null
  optionId?: Id | null
}

export type GradeResult = {
  /** Цілий відсоток 0–100 */
  score: number
  correct: number
  total: number
  unansweredQuestionIds: string[]
}

/**
 * Оцінює спробу на сервері. Відповідь зараховується, лише якщо обраний варіант
 * належить саме цьому питанню.
 */
export const gradeAttempt = (
  questions: GradableQuestion[],
  answers: AttemptAnswer[],
): GradeResult => {
  const answerByQuestion = new Map<string, string>()
  for (const answer of answers) {
    if (answer.questionId == null || answer.optionId == null) continue
    answerByQuestion.set(String(answer.questionId), String(answer.optionId))
  }

  let correct = 0
  const unansweredQuestionIds: string[] = []

  for (const question of questions) {
    const questionId = String(question.id)
    const options = question.options ?? []
    const chosenId = answerByQuestion.get(questionId)
    const chosen = options.find((option) => String(option.id) === chosenId)

    if (!chosen) {
      unansweredQuestionIds.push(questionId)
      continue
    }
    if (chosen.isCorrect) correct += 1
  }

  const total = questions.length
  return {
    score: total === 0 ? 0 : Math.round((correct / total) * 100),
    correct,
    total,
    unansweredQuestionIds,
  }
}
