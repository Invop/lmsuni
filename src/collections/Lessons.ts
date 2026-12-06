import { APIError, type CollectionConfig } from 'payload'

import {
  canReadCourseContent,
  ownCourseOptions,
  ownCoursesBaseFilter,
  ownCourseChildren,
  ownsCourseInData,
  publishedOrOwnCourse,
  relId,
} from '@/access'
import { isVideoUrl } from '@/lib/video'

const isTextLesson = (data: { type?: string | null } | undefined) => data?.type !== 'video'
const isVideoLesson = (data: { type?: string | null } | undefined) => data?.type === 'video'

const contentAccess = { read: canReadCourseContent }

export const Lessons: CollectionConfig = {
  slug: 'lessons',
  labels: { singular: 'Урок', plural: 'Уроки' },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'course', 'type', 'order'],
    baseFilter: ownCoursesBaseFilter('course.'),
  },
  defaultSort: 'order',
  access: {
    create: ownsCourseInData,
    // Назви уроків опублікованого курсу видно всім (програма на сторінці курсу);
    // сам вміст закритий доступом до полів (лише записані та власник).
    read: publishedOrOwnCourse('course.'),
    update: ownCourseChildren,
    delete: ownCourseChildren,
  },
  hooks: {
    beforeChange: [
      // Новий урок без порядку додається в кінець списку.
      async ({ data, operation, req }) => {
        if (operation !== 'create' || typeof data.order === 'number') return data
        const last = await req.payload.find({
          collection: 'lessons',
          where: { course: { equals: relId(data.course) } },
          sort: '-order',
          limit: 1,
          depth: 0,
          select: { order: true },
          overrideAccess: true,
          req,
        })
        data.order = (last.docs[0]?.order ?? -1) + 1
        return data
      },
    ],
    beforeDelete: [
      // Останній урок опублікованого курсу видалити не можна.
      async ({ id, req, context }) => {
        if (context.cascadeDelete) return
        const lesson = await req.payload.findByID({
          collection: 'lessons',
          id,
          depth: 1,
          overrideAccess: true,
          req,
        })
        const course = typeof lesson.course === 'object' ? lesson.course : null
        if (course?.status !== 'published') return

        const { totalDocs } = await req.payload.count({
          collection: 'lessons',
          where: { course: { equals: course.id } },
          overrideAccess: true,
          req,
        })
        if (totalDocs <= 1) {
          throw new APIError(
            'Це останній урок опублікованого курсу. Спершу зніміть курс з публікації.',
            400,
            undefined,
            true,
          )
        }
      },
    ],
  },
  fields: [
    {
      name: 'course',
      label: 'Курс',
      type: 'relationship',
      relationTo: 'courses',
      required: true,
      index: true,
      access: { update: () => false },
      filterOptions: ownCourseOptions(''),
    },
    {
      name: 'title',
      label: 'Назва',
      type: 'text',
      required: true,
      validate: (value: string | null | undefined) =>
        value?.trim() ? true : 'Вкажіть назву уроку',
    },
    {
      name: 'type',
      label: 'Тип',
      type: 'radio',
      required: true,
      defaultValue: 'text',
      options: [
        { label: 'Текст', value: 'text' },
        { label: 'Відео', value: 'video' },
      ],
    },
    {
      name: 'content',
      label: 'Текст уроку',
      type: 'richText',
      access: contentAccess,
      admin: { condition: (data) => isTextLesson(data) },
      validate: (value: unknown, { siblingData }: { siblingData: { type?: string } }) => {
        if (!isTextLesson(siblingData)) return true
        return hasRichText(value) ? true : 'Додайте текст уроку'
      },
    },
    {
      name: 'videoUrl',
      label: 'Посилання на відео',
      type: 'text',
      access: contentAccess,
      admin: {
        condition: (data) => isVideoLesson(data),
        description: 'YouTube або Vimeo',
      },
      validate: (
        value: string | null | undefined,
        { siblingData }: { siblingData: { type?: string } },
      ) => {
        if (!isVideoLesson(siblingData)) return true
        if (!value?.trim()) return 'Вкажіть посилання на відео'
        return isVideoUrl(value) ? true : 'Потрібне посилання YouTube або Vimeo'
      },
    },
    {
      name: 'videoDescription',
      label: 'Опис відео',
      type: 'textarea',
      access: contentAccess,
      admin: { condition: (data) => isVideoLesson(data) },
    },
    {
      name: 'order',
      label: 'Порядок',
      type: 'number',
      index: true,
      min: 0,
      admin: {
        position: 'sidebar',
        step: 1,
        description: 'Менше значення — вище в списку. Порожнє — у кінець.',
      },
    },
  ],
}

/** Чи містить Lexical-документ хоч якийсь текст. */
function hasRichText(value: unknown): boolean {
  const walk = (node: unknown): boolean => {
    if (!node || typeof node !== 'object') return false
    const { text, children, type } = node as { text?: string; children?: unknown[]; type?: string }
    if (typeof text === 'string' && text.trim()) return true
    // Зображення, вбудовані блоки тощо теж вважаємо вмістом.
    if (type === 'upload' || type === 'block' || type === 'relationship') return true
    return Array.isArray(children) && children.some(walk)
  }
  return walk((value as { root?: unknown } | null)?.root)
}
