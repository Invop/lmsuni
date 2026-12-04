import { z } from 'zod'

export const answersSchema = (count: number) =>
  z.object({
    answers: z.array(z.string().min(1, 'Оберіть варіант відповіді')).length(count),
  })
