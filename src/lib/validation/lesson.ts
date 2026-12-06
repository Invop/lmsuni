import { z } from './zod'

import { isVideoUrl } from '@/lib/video'

export const lessonSchema = z
  .object({
    title: z.string().trim().min(1, 'Вкажіть назву уроку'),
    type: z.enum(['text', 'video']),
    body: z.string().trim(),
    videoUrl: z.string().trim(),
    videoDescription: z.string().trim(),
  })
  .superRefine((v, ctx) => {
    if (v.type === 'text') {
      if (!v.body) ctx.addIssue({ code: 'custom', path: ['body'], message: 'Додайте текст уроку' })
      return
    }
    if (!v.videoUrl) {
      ctx.addIssue({ code: 'custom', path: ['videoUrl'], message: 'Вставте посилання на відео' })
    } else if (!isVideoUrl(v.videoUrl)) {
      ctx.addIssue({
        code: 'custom',
        path: ['videoUrl'],
        message: 'Підтримуються лише посилання YouTube або Vimeo',
      })
    }
  })

export type LessonValues = z.infer<typeof lessonSchema>
