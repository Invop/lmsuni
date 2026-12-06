import { Forbidden, type CollectionBeforeOperationHook } from 'payload'

import { isAdmin } from '@/access'

/**
 * Поля, значення яких бачать не всі, хто бачить сам документ: вміст уроку й правильні відповіді.
 * Право читати їх Payload дає викладачу й без документа (`staffOnCreateForm`), а саме так він
 * перевіряє фільтр і сортування. Тож без цієї перевірки викладач міг би фільтрувати чужі
 * опубліковані уроки за вмістом і чужі тести за правильною відповіддю.
 */
const PROTECTED_FIELDS = new Set(['content', 'videoUrl', 'videoDescription', 'isCorrect'])

/** `questions.options.isCorrect`, `questions__options__isCorrect` (GraphQL), `-content` (сортування). */
const touchesPath = (path: string): boolean =>
  path
    .trim()
    .replace(/^-/, '')
    .replace(/__/g, '.')
    .split('.')
    .some((segment) => PROTECTED_FIELDS.has(segment))

/** Будь-який ключ фільтра на будь-якій глибині: `and`/`or`, шляхи через зв'язки, вкладені умови. */
export const whereTouchesProtected = (where: unknown): boolean => {
  if (Array.isArray(where)) return where.some(whereTouchesProtected)
  if (!where || typeof where !== 'object') return false
  return Object.entries(where).some(
    ([key, value]) => touchesPath(key) || whereTouchesProtected(value),
  )
}

export const sortTouchesProtected = (sort: unknown): boolean =>
  (Array.isArray(sort) ? sort : typeof sort === 'string' ? sort.split(',') : []).some(
    (path) => typeof path === 'string' && touchesPath(path),
  )

type QueryArgs = {
  overrideAccess?: boolean
  where?: unknown
  sort?: unknown
  joins?: false | Record<string, false | { where?: unknown; sort?: unknown } | undefined>
}

/**
 * Викладач не фільтрує й не сортує за захищеними полями: ні в самій колекції, ні через зв'язок,
 * ні в `joins`. Суперадмін і серверний код з `overrideAccess` можуть. Студентам і гостям такі
 * запити відхиляє сам Payload: без документа поля їм закриті.
 */
export const guardProtectedQueries: CollectionBeforeOperationHook = ({ args, req }) => {
  const query = args as QueryArgs
  if (query.overrideAccess || !isAdmin(req.user)) return args
  const joins = query.joins ? Object.values(query.joins) : []
  const touches =
    whereTouchesProtected(query.where) ||
    sortTouchesProtected(query.sort) ||
    joins.some(
      (join) => join && (whereTouchesProtected(join.where) || sortTouchesProtected(join.sort)),
    )
  if (touches) throw new Forbidden(req.t)
  return args
}
