import { describe, expect, it } from 'vitest'

import { lessonSchema } from '@/lib/validation/lesson'

import { errorsOf } from './errors-of'

const lesson = { title: '', type: 'text', body: '', videoUrl: '', videoDescription: '' }

describe('lessonSchema', () => {
  it('текстовий урок: вимагає назву і текст', () => {
    expect(errorsOf(lessonSchema, lesson)).toEqual({
      title: 'Вкажіть назву уроку',
      body: 'Додайте текст уроку',
    })
  })

  it('відеоурок: вимагає посилання', () => {
    expect(errorsOf(lessonSchema, { ...lesson, title: 'Т', type: 'video' })).toEqual({
      videoUrl: 'Вставте посилання на відео',
    })
  })

  it('відеоурок: відхиляє непідтримуваний хостинг', () => {
    expect(
      errorsOf(lessonSchema, {
        ...lesson,
        title: 'Т',
        type: 'video',
        videoUrl: 'https://drive.google.com/file/d/1aB3xYz/view',
      }),
    ).toEqual({ videoUrl: 'Підтримуються лише посилання YouTube або Vimeo' })
  })

  it('відеоурок: приймає YouTube без тексту', () => {
    expect(
      lessonSchema.safeParse({
        ...lesson,
        title: 'Т',
        type: 'video',
        videoUrl: 'https://www.youtube.com/watch?v=kqtD5dpn9C8',
      }).success,
    ).toBe(true)
  })
})
