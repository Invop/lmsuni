import { getPayload, type Payload } from 'payload'
import { beforeAll, describe, expect, it, vi } from 'vitest'

import config from '@/payload.config'
import { getCourseDetail } from '@/lib/data/course'
import { getLessonView, getTestView } from '@/lib/data/learn-views'
import type { User } from '@/payload-types'

import { seededCourse } from '../helpers/student'

let payload: Payload
let maria: User
let taras: User
let olena: User
let andrii: User
let js: { id: number; lessonIds: number[] }
let ux: { id: number; lessonIds: number[] }
let draftId: number

const userByEmail = async (email: string) => {
  const { docs } = await payload.find({
    collection: 'users',
    where: { email: { equals: email } },
    limit: 1,
    overrideAccess: true,
  })
  if (!docs[0]) throw new Error(`Seed user ${email} is missing (run pnpm seed on an empty DB)`)
  return docs[0]
}

describe('learn views (seeded lms.db)', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })
    maria = await userByEmail('maria@lms.local')
    taras = await userByEmail('taras@lms.local')
    olena = await userByEmail('olena@lms.local')
    andrii = await userByEmail('andrii@lms.local')
    js = await seededCourse(payload, 'Основи JavaScript')
    ux = await seededCourse(payload, 'Вступ до UX-дизайну')
    draftId = (await seededCourse(payload, 'Python для аналізу даних')).id
  })

  it('course detail carries the learner block for enrolled viewers only', async () => {
    expect((await getCourseDetail(payload, maria, String(js.id)))?.learner).toEqual({
      progress: 40,
      completedLessonIds: js.lessonIds.slice(0, 2),
      continueHref: `/courses/${js.id}/lessons/${js.lessonIds[2]}`,
    })
    expect((await getCourseDetail(payload, taras, String(js.id)))?.learner).toBeNull()
    expect((await getCourseDetail(payload, olena, String(js.id)))?.learner).toBeNull()
  })

  it('text lesson for an enrolled student', async () => {
    const r = await getLessonView(payload, maria, String(js.id), String(js.lessonIds[1]))
    expect(r).toMatchObject({
      kind: 'open',
      view: {
        course: { id: js.id, title: 'Основи JavaScript' },
        index: 1,
        done: true,
        progress: 40,
        bestTestScore: 67,
        test: { questionCount: 3, passingScore: 70 },
        lesson: { title: 'Змінні та типи даних', type: 'text', videoEmbedUrl: null },
        prevHref: `/courses/${js.id}/lessons/${js.lessonIds[0]}`,
        nextHref: `/courses/${js.id}/lessons/${js.lessonIds[2]}`,
      },
    })
    expect(r.kind === 'open' && r.view.lesson.content).toBeTruthy()
    expect(r.kind === 'open' && r.view.lessons.map((l) => l.done)).toEqual([
      true,
      true,
      false,
      false,
    ])
  })

  it('reads the lesson for the student at depth 1, so rich-text uploads are filled', async () => {
    const findByID = vi.spyOn(payload, 'findByID')
    try {
      await getLessonView(payload, maria, String(js.id), String(js.lessonIds[1]))
      expect(findByID).toHaveBeenCalledWith(
        expect.objectContaining({
          collection: 'lessons',
          depth: 1,
          overrideAccess: false,
          user: maria,
        }),
      )
    } finally {
      findByID.mockRestore()
    }
  })

  it('video lessons; the last one leads to the test', async () => {
    expect(
      await getLessonView(payload, maria, String(js.id), String(js.lessonIds[2])),
    ).toMatchObject({
      kind: 'open',
      view: {
        lesson: {
          type: 'video',
          videoEmbedUrl: 'https://www.youtube-nocookie.com/embed/W6NZfCO5SIk',
          videoDescription: 'Як оголошувати функції, передавати аргументи й повертати значення.',
        },
      },
    })
    expect(
      await getLessonView(payload, maria, String(js.id), String(js.lessonIds[3])),
    ).toMatchObject({
      kind: 'open',
      view: {
        nextHref: `/courses/${js.id}/test`,
        lesson: { videoEmbedUrl: 'https://player.vimeo.com/video/76979871', videoDescription: '' },
      },
    })
  })

  it('locked and not-found', async () => {
    const l0 = String(js.lessonIds[0])
    expect(await getLessonView(payload, null, String(js.id), l0)).toEqual({
      kind: 'locked',
      viewer: 'guest',
    })
    expect(await getLessonView(payload, taras, String(js.id), l0)).toEqual({
      kind: 'locked',
      viewer: 'student',
    })
    expect(await getLessonView(payload, olena, String(js.id), l0)).toEqual({
      kind: 'locked',
      viewer: 'owner',
    })
    expect(await getLessonView(payload, andrii, String(js.id), l0)).toEqual({
      kind: 'locked',
      viewer: 'teacher',
    })
    expect(await getTestView(payload, andrii, String(js.id))).toEqual({
      kind: 'locked',
      viewer: 'teacher',
    })
    for (const [c, l] of [
      [String(js.id), String(ux.lessonIds[0])],
      ['abc', l0],
      [String(js.id), 'abc'],
      [String(js.id), '999999'],
      [String(draftId), l0],
    ]) {
      expect(await getLessonView(payload, maria, c, l)).toEqual({ kind: 'not-found' })
    }
  })

  it('the test view hides the answers', async () => {
    const r = await getTestView(payload, maria, String(js.id))
    expect(r).toMatchObject({ kind: 'open', view: { passingScore: 70, bestTestScore: 67 } })
    expect(JSON.stringify(r)).not.toContain('isCorrect')
    expect(r.kind === 'open' && r.view.questions[0]).toEqual({
      id: expect.any(String),
      text: 'Яким ключовим словом оголошують змінну, значення якої не змінюватиметься?',
      options: ['var', 'let', 'const'].map((text) => ({ id: expect.any(String), text })),
    })
    expect(await getTestView(payload, taras, String(js.id))).toEqual({
      kind: 'locked',
      viewer: 'student',
    })
    expect(await getTestView(payload, taras, String(ux.id))).toEqual({ kind: 'not-found' })
  })
})
