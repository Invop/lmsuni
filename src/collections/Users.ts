import {
  ValidationError,
  type CollectionBeforeChangeHook,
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

/**
 * Ролі: `user` — студент, `admin` — викладач, `superadmin` — власник платформи.
 * Реєстрація завжди створює `user`; роль студент ↔ викладач змінює суперадмін,
 * а `superadmin` дає лише seed (і перший користувач порожньої бази).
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
    // Відкриє суперадміну окреме завдання разом із каскадом видалення.
    delete: () => false,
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
    beforeChange: [firstUserIsSuperAdmin],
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
