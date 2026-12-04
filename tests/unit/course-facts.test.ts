import { describe, expect, it } from 'vitest'

import { courseFacts } from '@/lib/course-facts'

describe('courseFacts', () => {
  it('змішані уроки з тестом', () => {
    expect(
      courseFacts({
        lessonTypes: [...Array(8).fill('text'), ...Array(4).fill('video')],
        test: { questionCount: 10, passingScore: 70 },
      }),
    ).toEqual({
      summary: '12 уроків · підсумковий тест',
      lessonsLine: '12 уроків: 8 текстових і 4 відео',
      testLine: '10 питань · прохідний бал 70\u00a0%',
    })
  })

  it('лише текстові уроки без тесту', () => {
    expect(courseFacts({ lessonTypes: ['text', 'text', 'text'], test: null })).toEqual({
      summary: '3 уроки',
      lessonsLine: '3 уроки: 3 текстові',
      testLine: null,
    })
  })

  it('один відеоурок', () => {
    expect(
      courseFacts({ lessonTypes: ['video'], test: { questionCount: 1, passingScore: 60 } })
        .lessonsLine,
    ).toBe('1 урок: 1 відео')
  })

  it('одне питання в тесті', () => {
    expect(
      courseFacts({ lessonTypes: ['text'], test: { questionCount: 1, passingScore: 60 } }).testLine,
    ).toBe('1 питання · прохідний бал 60\u00a0%')
  })

  it('без уроків — лише кількість', () => {
    expect(courseFacts({ lessonTypes: [], test: null }).lessonsLine).toBe('0 уроків')
  })
})
