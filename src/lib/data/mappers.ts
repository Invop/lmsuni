import { relId } from '@/access'
import type { QuizTakeQuestion } from '@/components/forms/quiz-take-form'
import type { TestStatus } from '@/lib/course-facts'
import { continueStep, stepHref } from '@/lib/learn-path'
import { computeProgress, isTestPassed } from '@/lib/progress'
import { routes } from '@/lib/routes'
import type { Course, Enrollment, Test, User } from '@/payload-types'

export type CatalogCard = {
  id: number
  title: string
  description: string
  teacherName: string
  lessonCount: number
  hasTest: boolean
  progress: number | null
}

export type DashboardCard = {
  courseId: number
  title: string
  description: string
  teacherName: string
  lessonCount: number
  completedCount: number
  progress: number
  continueHref: string
  test: { status: TestStatus; bestScore: number | null } | null
}

export const testStatus = (best: number | null | undefined, passing: number): TestStatus => {
  if (typeof best !== 'number') return 'not-attempted'
  return isTestPassed(best, passing) ? 'passed' : 'failed'
}

/** Ім'я викладача; порожнє, якщо власник не підвантажений (або недоступний). */
export const teacherNameOf = (course: Course): string =>
  typeof course.owner === 'object' ? ((course.owner as User).name ?? '') : ''

export const lessonIdsOf = (course: Course): (number | string)[] =>
  (course.lessons?.docs ?? []).map((lesson) => relId(lesson)!)

/** Тест курсу, якщо він підвантажений (join на depth ≥ 1). */
export const testOf = (course: Course): Test | null => {
  const doc = course.test?.docs?.[0]
  return doc && typeof doc === 'object' ? doc : null
}

export const progressOf = (course: Course, enrollment: Enrollment): number => {
  const test = testOf(course)
  return computeProgress({
    lessonIds: lessonIdsOf(course),
    completedLessonIds: (enrollment.completedLessons ?? []).map((lesson) => relId(lesson)!),
    hasTest: Boolean(test),
    testPassed: test ? isTestPassed(enrollment.bestTestScore, test.passingScore) : false,
  })
}

/** Пройдені уроки саме цього курсу, у порядку курсу. */
export const completedIdsOf = (course: Course, enrollment: Enrollment): number[] => {
  const done = new Set((enrollment.completedLessons ?? []).map((lesson) => Number(relId(lesson))))
  return lessonIdsOf(course)
    .map(Number)
    .filter((id) => done.has(id))
}

/** Куди вести студента: перший непройдений крок, а коли все пройдено, на сторінку курсу. */
export const continueHrefOf = (course: Course, enrollment: Enrollment): string => {
  const test = testOf(course)
  const step = continueStep({
    lessonIds: lessonIdsOf(course).map(Number),
    completedIds: completedIdsOf(course, enrollment),
    hasTest: Boolean(test),
    testPassed: test ? isTestPassed(enrollment.bestTestScore, test.passingScore) : false,
  })
  return step ? stepHref(course.id, step) : routes.course(course.id)
}

/** Питання для клієнта: поле за полем, без `isCorrect`. */
export const toQuizQuestions = (test: Test): QuizTakeQuestion[] =>
  test.questions.map((question) => ({
    id: String(question.id),
    text: question.text,
    options: question.options.map((option) => ({ id: String(option.id), text: option.text })),
  }))

export const toCatalogCard = (course: Course, enrollment?: Enrollment): CatalogCard => ({
  id: course.id,
  title: course.title,
  description: course.description ?? '',
  teacherName: teacherNameOf(course),
  lessonCount: lessonIdsOf(course).length,
  hasTest: Boolean(testOf(course)),
  progress: enrollment ? progressOf(course, enrollment) : null,
})

export const toDashboardCard = (enrollment: Enrollment): DashboardCard => {
  const course = enrollment.course as Course
  const test = testOf(course)
  const lessonIds = new Set(lessonIdsOf(course).map(String))
  const completedCount = new Set(
    (enrollment.completedLessons ?? []).map((lesson) => String(relId(lesson))),
  )
  return {
    courseId: course.id,
    title: course.title,
    description: course.description ?? '',
    teacherName: teacherNameOf(course),
    lessonCount: lessonIds.size,
    completedCount: [...completedCount].filter((id) => lessonIds.has(id)).length,
    progress: progressOf(course, enrollment),
    continueHref: continueHrefOf(course, enrollment),
    test: test
      ? {
          status: testStatus(enrollment.bestTestScore, test.passingScore),
          bestScore: enrollment.bestTestScore ?? null,
        }
      : null,
  }
}
