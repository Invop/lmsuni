import { ValidationError, type CollectionConfig, type Where } from 'payload'

import { adminOnly, adminOnlyField, isAdmin, sameId } from '@/access'

export const MIN_PASSWORD_LENGTH = 8

/**
 * Ролі: `user` — студент, `admin` — викладач.
 * Реєстрація завжди створює `user`; роль `admin` видає інший адмін або seed.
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
    // Адмінка Payload — лише для викладачів; основні екрани — власний фронтенд.
    admin: ({ req }) => isAdmin(req.user),
    // Реєстрація відкрита.
    create: () => true,
    // Профілі викладачів публічні (імʼя в каталозі). Студент бачить себе,
    // викладач — ще й студентів своїх курсів.
    read: async ({ req }) => {
      const teachers: Where = { role: { equals: 'admin' } }
      if (!req.user) return teachers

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
    update: ({ req }) => {
      if (!req.user) return false
      if (isAdmin(req.user)) return true
      return { id: { equals: req.user.id } }
    },
    delete: adminOnly,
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
    beforeChange: [
      // Перший користувач системи стає адміном, інакше в адмінку ніхто не зайде.
      async ({ data, operation, req }) => {
        if (operation !== 'create') return data
        const { totalDocs } = await req.payload.count({
          collection: 'users',
          overrideAccess: true,
          req,
        })
        if (totalDocs === 0) data.role = 'admin'
        return data
      },
    ],
  },
  fields: [
    // password і решту auth-полів додає Payload. Поле email теж його, тут лише
    // доповнюємо доступом: email бачать сам користувач і викладачі (таблиця студентів).
    {
      name: 'email',
      type: 'email',
      required: true,
      access: {
        read: ({ req, doc }) => isAdmin(req.user) || sameId(req.user?.id, doc?.id),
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
      ],
      access: {
        create: adminOnlyField,
        update: adminOnlyField,
      },
      admin: { position: 'sidebar' },
    },
  ],
}
