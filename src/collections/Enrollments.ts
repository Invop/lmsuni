import { ValidationError, type CollectionConfig } from 'payload'

import { guardProtectedQueries } from '@/collections/hooks/protected-queries'

import {
  adminOnlyField,
  denyField,
  isAdmin,
  isSuperAdmin,
  ownCourseOptions,
  ownCoursesBaseFilter,
  relId,
  studentOnly,
} from '@/access'
import { enrollmentProgress } from '@/collections/hooks/enrollment-progress'

/**
 * Запис студента на курс. Тут же зберігаються пройдені уроки та найкращий
 * результат тесту, з яких рахується прогрес (src/lib/progress.ts).
 */
export const Enrollments: CollectionConfig = {
  slug: 'enrollments',
  labels: { singular: 'Запис на курс', plural: 'Записи на курси' },
  admin: {
    defaultColumns: ['user', 'course', 'progress', 'bestTestScore', 'createdAt'],
    baseFilter: ownCoursesBaseFilter('course.'),
  },
  // Повторний запис неможливий і на рівні БД.
  indexes: [{ fields: ['user', 'course'], unique: true }],
  access: {
    create: studentOnly,
    read: ({ req }) => {
      if (!req.user) return false
      if (isSuperAdmin(req.user)) return true
      const own = { user: { equals: req.user.id } }
      if (isAdmin(req.user)) return { or: [own, { 'course.owner': { equals: req.user.id } }] }
      return own
    },
    // Позначки пройдених уроків змінює лише студент і лише у своєму записі;
    // запис колишнього студента, який став викладачем, заморожений.
    // Суперадмін правий завжди.
    update: ({ req }) => {
      if (isSuperAdmin(req.user)) return true
      return req.user?.role === 'user' ? { user: { equals: req.user.id } } : false
    },
    // Видаляє суперадмін; решту записів прибирає каскад курсу чи акаунта (overrideAccess).
    delete: ({ req }) => isSuperAdmin(req.user),
  },
  hooks: {
    beforeOperation: [guardProtectedQueries],
    // Разом із записом зникають спроби студента на цьому курсі. `context` тут не читаємо:
    // масове видалення ділить один `req`, і прапорець каскаду з першого рядка лишився б
    // і для наступних. Всередині каскаду курсу чи акаунта спроб уже немає, запит нічого не видалить.
    afterDelete: [
      async ({ doc, req }) => {
        await req.payload.delete({
          collection: 'test-attempts',
          where: {
            and: [{ user: { equals: relId(doc.user) } }, { course: { equals: relId(doc.course) } }],
          },
          overrideAccess: true,
          context: { cascadeDelete: true },
          req,
        })
      },
    ],
    beforeChange: [
      async ({ data, operation, originalDoc, req }) => {
        const courseId = relId(data.course ?? originalDoc?.course)

        if (operation === 'create') {
          const course = await req.payload.findByID({
            collection: 'courses',
            id: courseId!,
            depth: 0,
            disableErrors: true,
            overrideAccess: true,
            req,
          })
          if (!course || course.status !== 'published') {
            throw new ValidationError({
              collection: 'enrollments',
              errors: [{ path: 'course', message: 'Записатися можна лише на опублікований курс' }],
            })
          }

          const { totalDocs } = await req.payload.count({
            collection: 'enrollments',
            where: {
              and: [{ user: { equals: relId(data.user) } }, { course: { equals: courseId } }],
            },
            overrideAccess: true,
            req,
          })
          if (totalDocs > 0) {
            throw new ValidationError({
              collection: 'enrollments',
              errors: [{ path: 'course', message: 'Ви вже записані на цей курс' }],
            })
          }
        }

        // Позначати пройденими можна лише уроки цього курсу.
        const lessonIds = ((data.completedLessons ?? []) as unknown[]).map((v) =>
          relId(v as number),
        )
        if (lessonIds.length) {
          const { totalDocs } = await req.payload.count({
            collection: 'lessons',
            where: { and: [{ id: { in: lessonIds } }, { course: { equals: courseId } }] },
            overrideAccess: true,
            req,
          })
          if (totalDocs !== new Set(lessonIds.map(String)).size) {
            throw new ValidationError({
              collection: 'enrollments',
              errors: [{ path: 'completedLessons', message: 'Урок не належить до цього курсу' }],
            })
          }
        }

        return data
      },
    ],
  },
  fields: [
    {
      name: 'user',
      label: 'Студент',
      type: 'relationship',
      relationTo: 'users',
      required: true,
      index: true,
      // Студент записує лише себе: значення з запиту відкидається, береться поточний користувач.
      defaultValue: ({ user }) => (user ? relId(user) : undefined),
      access: { create: adminOnlyField, update: denyField },
    },
    {
      name: 'course',
      label: 'Курс',
      type: 'relationship',
      relationTo: 'courses',
      required: true,
      index: true,
      access: { update: denyField },
      filterOptions: ownCourseOptions(''),
    },
    {
      name: 'completedLessons',
      label: 'Пройдені уроки',
      type: 'relationship',
      relationTo: 'lessons',
      hasMany: true,
      filterOptions: ({ data }) => ({ course: { equals: relId(data?.course) } }),
    },
    {
      // Оновлюється лише сервером після спроби тесту.
      name: 'bestTestScore',
      label: 'Кращий результат тесту, %',
      type: 'number',
      min: 0,
      max: 100,
      access: { create: denyField, update: denyField },
      admin: { readOnly: true, position: 'sidebar' },
    },
    {
      // Не зберігається: рахується під час читання і лише для власника курсу.
      name: 'progress',
      label: 'Прогрес, %',
      type: 'number',
      virtual: true,
      access: { create: denyField, update: denyField },
      admin: { readOnly: true },
      hooks: { afterRead: [enrollmentProgress] },
    },
  ],
}
