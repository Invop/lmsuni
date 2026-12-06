import { z } from './zod'

export const answersSchema = (count: number) =>
  z.object({
    answers: z.array(z.string().min(1, 'Оберіть варіант відповіді')).length(count),
  })

export const attemptAnswersSchema = z
  .array(z.object({ questionId: z.string().min(1), optionId: z.string().min(1) }))
  .min(1)
  .max(100)

export type QuizAnswer = { questionId: string; optionId: string }
