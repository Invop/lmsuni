import { z } from './zod'

export const MIN_OPTIONS = 2
export const MAX_OPTIONS = 5
export const DEFAULT_PASSING_SCORE = 60

const PASSING_SCORE_MESSAGE = 'Прохідний бал має бути від 1 до 100'

const questionSchema = z
  .object({
    text: z.string().trim().min(1, 'Введіть текст питання'),
    options: z
      .array(z.object({ text: z.string().trim().min(1, 'Введіть текст варіанта') }))
      .min(MIN_OPTIONS, 'Мінімум 2 варіанти')
      .max(MAX_OPTIONS, 'Максимум 5 варіантів'),
    correct: z.number().int().nullable(),
  })
  .refine((q) => q.correct !== null && q.correct >= 0 && q.correct < q.options.length, {
    path: ['correct'],
    message: 'Позначте правильну відповідь',
  })

export const quizSchema = z.object({
  passingScore: z
    .string()
    .trim()
    .refine((s) => /^\d+$/.test(s) && Number(s) >= 1 && Number(s) <= 100, PASSING_SCORE_MESSAGE)
    .transform(Number),
  questions: z.array(questionSchema).min(1, 'Додайте хоча б одне питання'),
})

export type QuizInput = z.input<typeof quizSchema>
export type QuizOutput = z.output<typeof quizSchema>
type Question = QuizInput['questions'][number]

export const blankQuestion = (): Question => ({
  text: '',
  options: [{ text: '' }, { text: '' }],
  correct: null,
})

/** Прибирає варіант; зсуває або скидає позначену правильну відповідь. Нижче MIN_OPTIONS не видаляє. */
export const removeOption = (q: Question, index: number): Question => {
  if (q.options.length <= MIN_OPTIONS) return q
  let correct = q.correct
  if (correct === index) correct = null
  else if (correct !== null && correct > index) correct -= 1
  return { ...q, options: q.options.filter((_, i) => i !== index), correct }
}
