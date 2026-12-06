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
import { recomputeBestTestScore } from '@/collections/hooks/best-test-score'
import { gradeAttempt } from '@/lib/grading'
import { isTestPassed } from '@/lib/progress'

/**
 * Спроба тесту. Клієнт надсилає лише `test` і `answers`; оцінку рахує сервер.
 * Перескладати можна без обмежень, у записі на курс зберігається найкращий результат.
 */
export const TestAttempts: CollectionConfig = {
  slug: 'test-attempts',
  labels: { singular: 'Спроба тесту', plural: 'Спроби тестів' },
  admin: {
    defaultColumns: ['user', 'course', 'score', 'passed', 'createdAt'],
    baseFilter: ownCoursesBaseFilter('course.'),
  },
  access: {
    create: studentOnly,
    read: ({ req }) => {
      if (!req.user) return false
      if (isSuperAdmin(req.user)) return true
      const own = { user: { equals: req.user.id } }
      if (isAdmin(req.user)) return { or: [own, { 'course.owner': { equals: req.user.id } }] }
      return own
    },
    update: () => false,
    delete: ({ req }) => isSuperAdmin(req.user),
  },
  hooks: {
    beforeOperation: [guardProtectedQueries],
    beforeChange: [
      async ({ data, operation, req }) => {
        if (operation !== 'create') return data

        const test = await req.payload.findByID({
          collection: 'tests',
          id: relId(data.test)!,
          depth: 1,
          disableErrors: true,
          overrideAccess: true, // потрібні правильні відповіді
          req,
        })
        const course = test && typeof test.course === 'object' ? test.course : null
        if (!test || !course || course.status !== 'published') {
          throw new ValidationError({
            collection: 'test-attempts',
            errors: [{ path: 'test', message: 'Тест недоступний' }],
          })
        }

        const { totalDocs: enrolled } = await req.payload.count({
          collection: 'enrollments',
          where: {
            and: [{ user: { equals: relId(data.user) } }, { course: { equals: course.id } }],
          },
          overrideAccess: true,
          req,
        })
        if (!enrolled) {
          throw new ValidationError({
            collection: 'test-attempts',
            errors: [{ path: 'test', message: 'Запишіться на курс, щоб пройти тест' }],
          })
        }

        const result = gradeAttempt(test.questions ?? [], data.answers ?? [])
        if (result.unansweredQuestionIds.length) {
          throw new ValidationError({
            collection: 'test-attempts',
            errors: [
              {
                path: 'answers',
                message: `Без відповіді: ${result.unansweredQuestionIds.length}`,
              },
            ],
          })
        }

        data.course = course.id
        data.score = result.score
        data.correct = result.correct
        data.total = result.total
        data.passed = isTestPassed(result.score, test.passingScore)
        return data
      },
    ],
    afterChange: [
      // Зараховується найкраща спроба.
      async ({ doc, operation, req }) => {
        if (operation !== 'create') return doc
        const { docs } = await req.payload.find({
          collection: 'enrollments',
          where: {
            and: [{ user: { equals: relId(doc.user) } }, { course: { equals: relId(doc.course) } }],
          },
          limit: 1,
          depth: 0,
          overrideAccess: true,
          req,
        })
        const enrollment = docs[0]
        if (enrollment && (enrollment.bestTestScore ?? -1) < doc.score) {
          await req.payload.update({
            collection: 'enrollments',
            id: enrollment.id,
            data: { bestTestScore: doc.score },
            overrideAccess: true,
            req,
          })
        }
        return doc
      },
    ],
    afterOperation: [
      // Масове видалення виконує рядки одночасно, тож «кращий результат» перераховуємо один раз
      // для кожної пари студент + курс, коли всі рядки вже видалено.
      async ({ operation, req, result }) => {
        if (operation !== 'delete' && operation !== 'deleteByID') return
        // Запис на курс видаляється разом зі спробами: перераховувати нічого.
        // Вкладені виклики Local API зливають `context` у спільний `req.context`, тож прапорець лишається до кінця запиту.
        if (req.context.cascadeDelete) return
        const deleted = operation === 'delete' ? result.docs : [result]
        const pairs = new Map<string, [number, number]>()
        for (const doc of deleted) {
          const pair: [number, number] = [Number(relId(doc.user)), Number(relId(doc.course))]
          pairs.set(pair.join(':'), pair)
        }
        for (const [userId, courseId] of pairs.values()) {
          await recomputeBestTestScore(req, userId, courseId)
        }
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
      defaultValue: ({ user }) => (user ? relId(user) : undefined),
      access: { create: adminOnlyField, update: denyField },
    },
    {
      name: 'test',
      label: 'Тест',
      type: 'relationship',
      relationTo: 'tests',
      required: true,
      index: true,
      filterOptions: ownCourseOptions('course.'),
    },
    {
      // Заповнює сервер з тесту.
      name: 'course',
      label: 'Курс',
      type: 'relationship',
      relationTo: 'courses',
      index: true,
      access: { create: denyField, update: denyField },
      admin: { readOnly: true },
      filterOptions: ownCourseOptions(''),
    },
    {
      name: 'answers',
      label: 'Відповіді',
      labels: { singular: 'Відповідь', plural: 'Відповіді' },
      type: 'array',
      fields: [
        { name: 'questionId', label: 'ID питання', type: 'text', required: true },
        { name: 'optionId', label: 'ID варіанта', type: 'text', required: true },
      ],
    },
    {
      name: 'score',
      label: 'Результат, %',
      type: 'number',
      min: 0,
      max: 100,
      access: { create: denyField, update: denyField },
      admin: { readOnly: true },
    },
    {
      name: 'correct',
      label: 'Правильних відповідей',
      type: 'number',
      min: 0,
      access: { create: denyField, update: denyField },
      admin: { readOnly: true },
    },
    {
      name: 'total',
      label: 'Усього питань',
      type: 'number',
      min: 0,
      access: { create: denyField, update: denyField },
      admin: { readOnly: true },
    },
    {
      name: 'passed',
      label: 'Складено',
      type: 'checkbox',
      access: { create: denyField, update: denyField },
      admin: { readOnly: true },
    },
  ],
}
