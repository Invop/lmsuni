import { z } from './zod'

export const COURSE_DESCRIPTION_MAX = 2000

const TITLE_MESSAGE = 'Назва має містити від 3 до 120 символів'

export const courseSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, { message: 'Вкажіть назву курсу', abort: true })
    .min(3, TITLE_MESSAGE)
    .max(120, TITLE_MESSAGE),
  description: z
    .string()
    .trim()
    .max(COURSE_DESCRIPTION_MAX, `Опис має містити не більше ${COURSE_DESCRIPTION_MAX} символів`),
})

export type CourseValues = z.infer<typeof courseSchema>
