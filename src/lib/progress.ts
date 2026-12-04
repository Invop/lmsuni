type Id = number | string

export type ProgressInput = {
  /** ID усіх уроків курсу */
  lessonIds: Id[]
  /** ID уроків, позначених студентом як пройдені */
  completedLessonIds: Id[]
  /** Чи є в курсі тест */
  hasTest: boolean
  /** Чи складено тест (найкраща спроба ≥ прохідного балу) */
  testPassed?: boolean
}

/** Тест складено, якщо найкраща спроба ≥ прохідного балу. */
export const isTestPassed = (
  bestScore: number | null | undefined,
  passingScore: number,
): boolean => typeof bestScore === 'number' && bestScore >= passingScore

/**
 * Прогрес = (пройдені уроки + 1, якщо тест складено) / (усі уроки + 1, якщо в курсі є тест).
 * Повертає цілий відсоток 0–100.
 */
export const computeProgress = ({
  lessonIds,
  completedLessonIds,
  hasTest,
  testPassed = false,
}: ProgressInput): number => {
  const lessons = new Set(lessonIds.map(String))
  const completed = new Set(completedLessonIds.map(String).filter((id) => lessons.has(id)))

  const total = lessons.size + (hasTest ? 1 : 0)
  if (total === 0) return 0

  const done = completed.size + (hasTest && testPassed ? 1 : 0)
  return Math.round((done / total) * 100)
}
