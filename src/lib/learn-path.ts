import { routes } from '@/lib/routes'

export type LearnStep = { kind: 'lesson'; lessonId: number } | { kind: 'test' }

const lessonStep = (lessonId: number): LearnStep => ({ kind: 'lesson', lessonId })
const testStep: LearnStep = { kind: 'test' }

export function continueStep(input: {
  lessonIds: number[]
  completedIds: number[]
  hasTest: boolean
  testPassed: boolean
}): LearnStep | null {
  const { lessonIds, completedIds, hasTest, testPassed } = input
  const done = new Set(completedIds)
  const firstOpen = lessonIds.find((id) => !done.has(id))
  if (firstOpen !== undefined) return lessonStep(firstOpen)
  if (hasTest && (lessonIds.length === 0 || !testPassed)) return testStep
  if (lessonIds.length > 0) return lessonStep(lessonIds[0])
  return null
}

export function lessonNeighbours(
  lessonIds: number[],
  currentId: number,
  hasTest: boolean,
): { prev: LearnStep | null; next: LearnStep | null } {
  const index = lessonIds.indexOf(currentId)
  if (index === -1) return { prev: null, next: null }
  const prev = index > 0 ? lessonStep(lessonIds[index - 1]) : null
  const next =
    index < lessonIds.length - 1 ? lessonStep(lessonIds[index + 1]) : hasTest ? testStep : null
  return { prev, next }
}

export function stepHref(courseId: number, step: LearnStep): string {
  return step.kind === 'lesson' ? routes.lesson(courseId, step.lessonId) : routes.test(courseId)
}
