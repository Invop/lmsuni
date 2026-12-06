import { ValidationError, type CollectionConfig, type FieldAccess } from 'payload'

import { guardProtectedQueries } from '@/collections/hooks/protected-queries'

import {
  managesCourse,
  ownCourseChildren,
  ownCourseOptions,
  ownCoursesBaseFilter,
  ownsCourseInData,
  publishedOrOwnCourse,
  staffOnCreateForm,
} from '@/access'

export const MIN_OPTIONS = 2
export const MAX_OPTIONS = 5
export const DEFAULT_PASSING_SCORE = 60

// Правильні відповіді не передаються на клієнт: бачать лише суперадмін і власник курсу
// (і персонал у формі нового тесту, де документа ще немає).
const answersVisibleToManager: FieldAccess = ({ id, req, doc }) =>
  staffOnCreateForm(req, id) ?? managesCourse(req, doc?.course)

type QuestionInput = { options?: { isCorrect?: boolean | null }[] | null }

export const Tests: CollectionConfig = {
  slug: 'tests',
  labels: { singular: 'Тест', plural: 'Тести' },
  admin: {
    useAsTitle: 'id',
    defaultColumns: ['course', 'passingScore', 'updatedAt'],
    baseFilter: ownCoursesBaseFilter('course.'),
  },
  access: {
    create: ownsCourseInData,
    read: publishedOrOwnCourse('course.'),
    update: ownCourseChildren,
    delete: ownCourseChildren,
  },
  hooks: {
    beforeOperation: [guardProtectedQueries],
    beforeValidate: [
      // У кожному питанні рівно одна правильна відповідь.
      ({ data }) => {
        const questions = (data?.questions ?? []) as QuestionInput[]
        const errors = questions.flatMap((question, index) => {
          const correct = (question.options ?? []).filter((option) => option.isCorrect).length
          return correct === 1
            ? []
            : [{ path: `questions.${index}.options`, message: 'Позначте правильну відповідь' }]
        })
        if (errors.length) throw new ValidationError({ collection: 'tests', errors })
        return data
      },
    ],
    beforeDelete: [
      async ({ id, req, context }) => {
        // Вкладені виклики Local API зливають `context` у спільний `req.context`, тож прапорець лишається до кінця запиту.
        if (context.cascadeDelete) return
        await req.payload.delete({
          collection: 'test-attempts',
          where: { test: { equals: id } },
          overrideAccess: true,
          req,
        })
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
      unique: true,
      access: { update: () => false },
      filterOptions: ownCourseOptions(''),
    },
    {
      name: 'passingScore',
      label: 'Прохідний бал, %',
      type: 'number',
      required: true,
      defaultValue: DEFAULT_PASSING_SCORE,
      validate: (value: number | null | undefined) =>
        typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 100
          ? true
          : 'Прохідний бал — ціле число від 1 до 100',
    },
    {
      name: 'questions',
      label: 'Питання',
      labels: { singular: 'Питання', plural: 'Питання' },
      type: 'array',
      required: true,
      minRows: 1,
      fields: [
        {
          name: 'text',
          label: 'Текст питання',
          type: 'textarea',
          required: true,
        },
        {
          name: 'options',
          label: 'Варіанти',
          labels: { singular: 'Варіант', plural: 'Варіанти' },
          type: 'array',
          required: true,
          minRows: MIN_OPTIONS,
          maxRows: MAX_OPTIONS,
          fields: [
            {
              name: 'text',
              label: 'Текст варіанта',
              type: 'text',
              required: true,
            },
            {
              name: 'isCorrect',
              label: 'Правильна відповідь',
              type: 'checkbox',
              defaultValue: false,
              access: { read: answersVisibleToManager },
            },
          ],
        },
      ],
    },
  ],
}
