import {
  LESSON_FORMS,
  QUESTION_FORMS,
  TEXT_LESSON_FORMS,
  countUk,
  formatPercent,
  pluralUk,
} from '@/lib/format'

export type TestStatus = 'passed' | 'failed' | 'not-attempted'

export function courseFacts(input: {
  lessonTypes: readonly ('text' | 'video')[]
  test: { questionCount: number; passingScore: number } | null
}): { summary: string; lessonsLine: string; testLine: string | null } {
  const { lessonTypes, test } = input
  const total = lessonTypes.length
  const textCount = lessonTypes.filter((t) => t === 'text').length
  const videoCount = lessonTypes.filter((t) => t === 'video').length

  const parts: string[] = []
  if (textCount > 0) parts.push(`${textCount} ${pluralUk(textCount, TEXT_LESSON_FORMS)}`)
  if (videoCount > 0) parts.push(`${videoCount} відео`)

  const count = countUk(total, LESSON_FORMS)
  return {
    summary: test ? `${count} · підсумковий тест` : count,
    lessonsLine: parts.length > 0 ? `${count}: ${parts.join(' і ')}` : count,
    testLine: test
      ? `${countUk(test.questionCount, QUESTION_FORMS)} · прохідний бал ${formatPercent(test.passingScore)}`
      : null,
  }
}
