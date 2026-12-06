import { ValidationError, type CollectionConfig } from 'payload'

import { guardProtectedQueries } from '@/collections/hooks/protected-queries'

import {
  isAdmin,
  isSuperAdmin,
  managesCourse,
  ownCoursesBaseFilter,
  publishedOrOwnCourse,
  relId,
  staffOnly,
  superAdminOnlyField,
} from '@/access'
import { routes } from '@/lib/routes'

export const COURSE_TITLE_MIN = 3
export const COURSE_TITLE_MAX = 120
export const COURSE_DESCRIPTION_MAX = 2000

/** Суперадмін змінює й видаляє будь-який курс, викладач лише власний. */
const ownCourses = (user: Parameters<typeof isAdmin>[0]) => {
  if (isSuperAdmin(user)) return true
  return isAdmin(user) ? { owner: { equals: user!.id } } : false
}

export const Courses: CollectionConfig = {
  slug: 'courses',
  labels: { singular: 'Курс', plural: 'Курси' },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'status', 'updatedAt'],
    baseFilter: ownCoursesBaseFilter(''),
    preview: (doc) => `${process.env.NEXT_PUBLIC_SERVER_URL ?? ''}${routes.course(String(doc.id))}`,
  },
  access: {
    create: staffOnly,
    // Опубліковані курси бачать усі; чернетки — лише власник і суперадмін.
    read: publishedOrOwnCourse(''),
    update: ({ req }) => ownCourses(req.user),
    delete: ({ req }) => ownCourses(req.user),
  },
  hooks: {
    beforeOperation: [guardProtectedQueries],
    beforeValidate: [
      ({ data }) => {
        if (typeof data?.title === 'string') data.title = data.title.trim()
        return data
      },
    ],
    beforeChange: [
      // Публікація можлива лише за наявності хоча б одного уроку.
      async ({ data, originalDoc, operation, req }) => {
        const becomesPublished =
          data.status === 'published' &&
          (operation === 'create' || originalDoc?.status !== 'published')
        if (!becomesPublished) return data

        const courseId = originalDoc?.id
        const { totalDocs } = courseId
          ? await req.payload.count({
              collection: 'lessons',
              where: { course: { equals: courseId } },
              overrideAccess: true,
              req,
            })
          : { totalDocs: 0 }

        if (totalDocs === 0) {
          throw new ValidationError({
            collection: 'courses',
            errors: [{ path: 'status', message: 'Додайте хоча б один урок' }],
          })
        }
        return data
      },
    ],
    // Видалення курсу прибирає уроки, тест, записи та спроби.
    beforeDelete: [
      async ({ id, req }) => {
        const context = { cascadeDelete: true }
        for (const collection of ['test-attempts', 'enrollments', 'tests', 'lessons'] as const) {
          await req.payload.delete({
            collection,
            where: { course: { equals: id } },
            overrideAccess: true,
            context,
            req,
          })
        }
      },
    ],
  },
  fields: [
    {
      name: 'title',
      label: 'Назва',
      type: 'text',
      required: true,
      validate: (value: string | null | undefined) => {
        const title = value?.trim() ?? ''
        if (!title) return 'Вкажіть назву курсу'
        if (title.length < COURSE_TITLE_MIN) {
          return `Назва має містити щонайменше ${COURSE_TITLE_MIN} символи`
        }
        if (title.length > COURSE_TITLE_MAX) {
          return `Назва має містити не більше ${COURSE_TITLE_MAX} символів`
        }
        return true
      },
    },
    {
      name: 'description',
      label: 'Опис',
      type: 'textarea',
      maxLength: COURSE_DESCRIPTION_MAX,
    },
    {
      name: 'status',
      label: 'Статус',
      type: 'select',
      required: true,
      defaultValue: 'draft',
      index: true,
      options: [
        { label: 'Чернетка', value: 'draft' },
        { label: 'Опубліковано', value: 'published' },
      ],
      admin: { position: 'sidebar' },
    },
    {
      name: 'owner',
      label: 'Власник',
      type: 'relationship',
      relationTo: 'users',
      required: true,
      index: true,
      // Викладач стає власником свого курсу й не може його передати; суперадмін
      // обирає викладача сам (за замовчуванням порожньо: без вибору буде помилка).
      defaultValue: ({ user }) => (isAdmin(user) ? relId(user) : undefined),
      access: {
        create: superAdminOnlyField,
        update: superAdminOnlyField,
      },
      filterOptions: { role: { equals: 'admin' } },
      admin: { position: 'sidebar' },
    },
    {
      // Порядок задає перетягування в адмінці: Payload зберігає ключ порядку в уроці
      // (`LESSON_ORDER_FIELD`) і за ним сортує цей join. Ліміт із запасом: при 0 адмінка
      // показує лише 10 рядків, а перетягнути урок на іншу сторінку таблиці не можна.
      name: 'lessons',
      label: 'Уроки',
      type: 'join',
      collection: 'lessons',
      on: 'course',
      orderable: true,
      defaultLimit: 100,
      admin: { defaultColumns: ['title', 'type'] },
    },
    {
      // Тест щонайбільше один: tests.course унікальне.
      name: 'test',
      label: 'Тест',
      type: 'join',
      collection: 'tests',
      on: 'course',
      defaultLimit: 1,
    },
    {
      // Студенти курсу й їхній прогрес: лише власнику. Сайт цей join не вантажить
      // (`joins: { students: false }`): Payload перевіряє доступ до записів, а не до поля.
      name: 'students',
      label: 'Студенти',
      type: 'join',
      collection: 'enrollments',
      on: 'course',
      defaultLimit: 100,
      admin: {
        allowCreate: false,
        defaultColumns: ['user', 'progress', 'bestTestScore', 'createdAt'],
      },
      access: { read: ({ req, doc }) => managesCourse(req, doc?.id) },
    },
  ],
}
