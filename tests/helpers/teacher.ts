import type { Payload } from 'payload'

import type { Lesson, User } from '@/payload-types'

export const TEACHER_PASSWORD = 'password123'

/** Lexical JSON з одним абзацом: достатньо для перевірки «текстовий урок має вміст». */
export function paragraph(text: string): NonNullable<Lesson['content']> {
  return {
    root: {
      type: 'root',
      format: '',
      indent: 0,
      version: 1,
      direction: 'ltr',
      children: [
        {
          type: 'paragraph',
          format: '',
          indent: 0,
          version: 1,
          direction: 'ltr',
          textFormat: 0,
          textStyle: '',
          children: [
            { type: 'text', text, format: 0, detail: 0, mode: 'normal', style: '', version: 1 },
          ],
        },
      ],
    },
  }
}

export async function createTeacher(
  payload: Payload,
  tag: string,
): Promise<{ user: User; email: string; password: string }> {
  const email = `e2e-teacher-${tag}-${Date.now()}@lms.local`
  const user = await payload.create({
    collection: 'users',
    data: { email, password: TEACHER_PASSWORD, name: 'Тестовий Викладач', role: 'admin' },
    overrideAccess: true,
  })
  return { user, email, password: TEACHER_PASSWORD }
}

export async function createCourseFor(
  payload: Payload,
  ownerId: number,
  opts: { title: string; lessons: string[]; publish?: boolean; test?: boolean },
): Promise<{ id: number; lessonIds: number[]; testId: number | null }> {
  const course = await payload.create({
    collection: 'courses',
    data: { title: opts.title, owner: ownerId, status: 'draft' },
    overrideAccess: true,
  })

  const lessonIds: number[] = []
  for (const title of opts.lessons) {
    const lesson = await payload.create({
      collection: 'lessons',
      data: { course: course.id, title, type: 'text', content: paragraph(title) },
      overrideAccess: true,
    })
    lessonIds.push(lesson.id)
  }

  let testId: number | null = null
  if (opts.test) {
    const test = await payload.create({
      collection: 'tests',
      data: {
        course: course.id,
        passingScore: 60,
        questions: [
          {
            text: 'Питання?',
            options: [
              { text: 'Так', isCorrect: true },
              { text: 'Ні', isCorrect: false },
            ],
          },
        ],
      },
      overrideAccess: true,
    })
    testId = test.id
  }

  if (opts.publish) {
    await payload.update({
      collection: 'courses',
      id: course.id,
      data: { status: 'published' },
      overrideAccess: true,
    })
  }
  return { id: course.id, lessonIds, testId }
}

export async function removeTeacher(payload: Payload, userId: number): Promise<void> {
  await payload.delete({
    collection: 'courses',
    where: { owner: { equals: userId } },
    overrideAccess: true,
  })
  await payload.delete({ collection: 'users', id: userId, overrideAccess: true })
}
