import {
  APIError,
  ValidationError,
  type CollectionBeforeChangeHook,
  type CollectionBeforeDeleteHook,
  type CollectionConfig,
  type Where,
} from 'payload'

import { isAdmin, isStaff, isSuperAdmin, sameId, superAdminOnlyField } from '@/access'

export const MIN_PASSWORD_LENGTH = 8

/**
 * Перший користувач порожньої бази стає суперадміном, інакше в адмінку ніхто не зайде.
 * Хук колекції йде після `beforeValidate` поля `role`, тож значення, яке він ставить, не відхиляється.
 */
export const firstUserIsSuperAdmin: CollectionBeforeChangeHook = async ({
  data,
  operation,
  req,
}) => {
  if (operation !== 'create') return data
  const { totalDocs } = await req.payload.count({
    collection: 'users',
    overrideAccess: true,
    req,
  })
  if (totalDocs === 0) data.role = 'superadmin'
  return data
}

const OWNS_COURSES = 'Спершу передайте курси цього викладача іншому викладачу'

const ownsCourses = async (
  req: Parameters<CollectionBeforeDeleteHook>[0]['req'],
  id: number | string,
) =>
  (
    await req.payload.count({
      collection: 'courses',
      where: { owner: { equals: id } },
      overrideAccess: true,
      req,
    })
  ).totalDocs > 0

/**
 * Викладач із курсами не стає студентом, поки курси не передано: курс без власника недоступний.
 * Хук колекції, тож діє і з `overrideAccess`.
 */
export const teacherKeepsCourses: CollectionBeforeChangeHook = async ({
  data,
  operation,
  originalDoc,
  req,
}) => {
  if (operation !== 'update' || originalDoc?.role !== 'admin') return data
  if (data.role === undefined || data.role === 'admin') return data
  if (await ownsCourses(req, originalDoc.id)) {
    throw new ValidationError({
      collection: 'users',
      errors: [{ path: 'role', message: OWNS_COURSES }],
    })
  }
  return data
}

/**
 * Видалення акаунта: викладач із курсами не видаляється; в решти прибираємо спроби й записи
 * до самого рядка, бо `user_id` у них NOT NULL зовнішній ключ. Файли в медіа лишаються без власника.
 */
export const deleteAccountCascade: CollectionBeforeDeleteHook = async ({ id, req }) => {
  if (await ownsCourses(req, id)) throw new APIError(OWNS_COURSES, 400, undefined, true)
  // Не покладаємось на ON DELETE SET NULL у базі: файли лишаються, але без власника.
  await req.payload.update({
    collection: 'media',
    where: { owner: { equals: id } },
    data: { owner: null },
    overrideAccess: true,
    req,
  })
  // Вкладені виклики Local API зливають `context` у спільний `req.context`, тож прапорець лишається до кінця запиту.
  const context = { cascadeDelete: true }
  for (const collection of ['test-attempts', 'enrollments'] as const) {
    await req.payload.delete({
      collection,
      where: { user: { equals: id } },
      overrideAccess: true,
      context,
      req,
    })
  }
}

/**
 * Ролі: `user` — студент, `admin` — викладач, `superadmin` — власник платформи.
 * Реєстрація завжди створює `user`; роль студент ↔ викладач змінює суперадмін,
 * а `superadmin` отримують лише акаунт із seed-а й перший користувач порожньої бази.
 */
export const Users: CollectionConfig = {
  slug: 'users',
  labels: { singular: 'Користувач', plural: 'Користувачі' },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'email', 'role', 'createdAt'],
  },
  auth: {
    tokenExpiration: 60 * 60 * 24 * 7, // 7 днів
  },
  access: {
    // Адмінка Payload — для викладачів і суперадміна; основні екрани — власний фронтенд.
    admin: ({ req }) => isStaff(req.user),
    // Реєстрація відкрита; з адмінки створює лише суперадмін.
    create: ({ req }) => !req.user || isSuperAdmin(req.user),
    // Профілі викладачів публічні (імʼя в каталозі). Студент бачить себе,
    // викладач — ще й студентів своїх курсів, суперадмін — усіх.
    read: async ({ req }) => {
      const teachers: Where = { role: { equals: 'admin' } }
      if (!req.user) return teachers
      if (isSuperAdmin(req.user)) return true

      const own: Where = { id: { equals: req.user.id } }
      if (!isAdmin(req.user)) return { or: [own, teachers] }

      const enrollments = await req.payload.find({
        collection: 'enrollments',
        where: { 'course.owner': { equals: req.user.id } },
        depth: 0,
        limit: 0,
        pagination: false,
        select: { user: true },
        overrideAccess: true,
        req,
      })
      const studentIds = enrollments.docs.map((e) =>
        typeof e.user === 'object' ? e.user.id : e.user,
      )
      return { or: [own, teachers, { id: { in: studentIds } }] }
    },
    // Суперадмін змінює будь-кого, решта — лише себе.
    update: ({ req }) => {
      if (!req.user) return false
      if (isSuperAdmin(req.user)) return true
      return { id: { equals: req.user.id } }
    },
    // Знімає блокування входу лише суперадмін: інакше будь-хто зі входом міг би скинути чужий лічильник спроб.
    unlock: ({ req }) => isSuperAdmin(req.user),
    // Видаляє лише суперадмін і ніколи суперадміна; записи й спроби прибирає каскад.
    delete: ({ req }) => (isSuperAdmin(req.user) ? { role: { not_equals: 'superadmin' } } : false),
  },
  hooks: {
    beforeValidate: [
      ({ data }) => {
        if (typeof data?.name === 'string') data.name = data.name.trim()
        if (typeof data?.password === 'string' && data.password.length < MIN_PASSWORD_LENGTH) {
          throw new ValidationError({
            collection: 'users',
            errors: [
              {
                path: 'password',
                message: `Пароль має містити щонайменше ${MIN_PASSWORD_LENGTH} символів`,
              },
            ],
          })
        }
        return data
      },
    ],
    beforeChange: [firstUserIsSuperAdmin, teacherKeepsCourses],
    beforeDelete: [deleteAccountCascade],
  },
  fields: [
    // password і решту auth-полів додає Payload. Поле email теж його, тут лише
    // доповнюємо доступом: email бачать сам користувач і викладачі (таблиця студентів).
    {
      name: 'email',
      type: 'email',
      required: true,
      access: {
        read: ({ req, doc }) => isStaff(req.user) || sameId(req.user?.id, doc?.id),
      },
    },
    {
      name: 'name',
      label: "Ім'я",
      type: 'text',
      required: true,
      minLength: 2,
      maxLength: 60,
    },
    {
      name: 'role',
      label: 'Роль',
      type: 'select',
      required: true,
      defaultValue: 'user',
      saveToJWT: true,
      options: [
        { label: 'Студент', value: 'user' },
        { label: 'Викладач', value: 'admin' },
        { label: 'Суперадмін', value: 'superadmin' },
      ],
      access: {
        create: superAdminOnlyField,
        // Роль суперадміна лише для читання; решті зміну мовчки відкидаємо.
        update: ({ req, doc }) => isSuperAdmin(req.user) && doc?.role !== 'superadmin',
      },
      hooks: {
        // Виконується до доступу поля й до beforeChange колекції: запит не може
        // ні видати, ні зняти суперадміна. Seed і хелпери (overrideAccess) пропускаємо.
        beforeValidate: [
          ({ value, previousValue, overrideAccess }) => {
            if (overrideAccess) return value
            const message =
              value === 'superadmin' && previousValue !== 'superadmin'
                ? 'Роль суперадміна видає лише seed'
                : previousValue === 'superadmin' && value !== 'superadmin'
                  ? 'Роль суперадміна не можна змінити'
                  : null
            if (message) {
              throw new ValidationError({
                collection: 'users',
                errors: [{ path: 'role', message }],
              })
            }
            return value
          },
        ],
      },
      // Пікер у адмінці не пропонує «Суперадмін»; валідація теж викликає цю функцію,
      // тому для самого суперадміна значення лишається допустимим.
      filterOptions: ({ options, siblingData }) =>
        options.filter((option) =>
          typeof option === 'string' || option.value !== 'superadmin'
            ? true
            : siblingData?.role === 'superadmin',
        ),
      admin: { position: 'sidebar' },
    },
  ],
}
