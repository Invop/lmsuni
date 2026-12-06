import type { Access, BaseFilter, FieldAccess, FilterOptions, PayloadRequest, Where } from 'payload'

import type { User } from '@/payload-types'

type RelValue = number | string | { id: number | string } | null | undefined

/** ID зі значення relationship-поля: воно буває і ID, і заповненим документом. */
export const relId = (value: RelValue): number | string | undefined => {
  if (value === null || value === undefined) return undefined
  return typeof value === 'object' ? value.id : value
}

export const sameId = (a: RelValue, b: RelValue): boolean => {
  const left = relId(a)
  const right = relId(b)
  return left !== undefined && right !== undefined && String(left) === String(right)
}

export const isAdmin = (user: PayloadRequest['user'] | User | null | undefined): boolean =>
  user?.role === 'admin'

export const isSuperAdmin = (user: Pick<User, 'role'> | null | undefined): boolean =>
  user?.role === 'superadmin'

/** Викладач або суперадмін: ті, кому відкрита адмінка. */
export const isStaff = (user: Pick<User, 'role'> | null | undefined): boolean =>
  isAdmin(user as User | null | undefined) || isSuperAdmin(user)

export const staffOnly: Access = ({ req }) => isStaff(req.user)

export const loggedIn: Access = ({ req }) => Boolean(req.user)

/** Лише студент (роль `user`): записується на курси й проходить тести. */
export const studentOnly: Access = ({ req }) => req.user?.role === 'user'

export const adminOnlyField: FieldAccess = ({ req }) => isAdmin(req.user)

export const superAdminOnlyField: FieldAccess = ({ req }) => isSuperAdmin(req.user)

export const denyField: FieldAccess = () => false

/*
 * Перевірки «власник курсу» і «записаний на курс» потрібні в доступі до полів,
 * який Payload викликає для кожного документа (і для кожного рядка масиву).
 * Кешуємо проміс на час одного запиту, щоб не робити однакових запитів до БД.
 */
const requestCache = new WeakMap<PayloadRequest, Map<string, Promise<unknown>>>()

export const requestCached = <T>(
  req: PayloadRequest,
  key: string,
  load: () => Promise<T>,
): Promise<T> => {
  let cache = requestCache.get(req)
  if (!cache) {
    cache = new Map()
    requestCache.set(req, cache)
  }
  let result = cache.get(key) as Promise<T> | undefined
  if (!result) {
    result = load()
    cache.set(key, result)
  }
  return result
}

/** Суперадмін керує будь-яким курсом (без запиту до БД), викладач лише власним. */
export const managesCourse = (req: PayloadRequest, courseId: RelValue): Promise<boolean> => {
  const id = relId(courseId)
  const user = req.user
  if (isSuperAdmin(user)) return Promise.resolve(true)
  if (!id || !user || !isAdmin(user)) return Promise.resolve(false)

  return requestCached(req, `owner:${id}:${user.id}`, async () => {
    const course = await req.payload
      .findByID({
        collection: 'courses',
        id,
        depth: 0,
        overrideAccess: true,
        disableErrors: true,
        select: { owner: true },
        req,
      })
      .catch(() => null)
    return Boolean(course && sameId(course.owner, user.id))
  })
}

export const isEnrolled = (req: PayloadRequest, courseId: RelValue): Promise<boolean> => {
  const id = relId(courseId)
  const user = req.user
  if (!id || !user) return Promise.resolve(false)

  return requestCached(req, `enrolled:${id}:${user.id}`, async () => {
    const { totalDocs } = await req.payload.count({
      collection: 'enrollments',
      where: { and: [{ user: { equals: user.id } }, { course: { equals: id } }] },
      overrideAccess: true,
      req,
    })
    return totalDocs > 0
  })
}

/**
 * Права на поле без збереженого документа (`id` немає). Так адмінка будує форму створення, а після
 * невдалого збереження бере загальні права колекції, теж без документа. Без цього форма нового
 * уроку чи тесту ховала б поля, які викладач мусить заповнити. Під час читання Payload передає
 * `id` документа.
 *
 * Так само, без документа, Payload перевіряє фільтр і сортування запиту. Тому фільтрувати чи
 * сортувати за цими полями викладачу забороняє окремо `guardProtectedQueries`.
 */
export const staffOnCreateForm = (req: PayloadRequest, id: unknown): boolean | null =>
  id === undefined || id === null ? isStaff(req.user) : null

/** Доступ до вмісту уроку: суперадмін, власник курсу або записаний студент. */
export const canReadCourseContent: FieldAccess = async ({ id, req, doc }) => {
  if (!req.user) return false
  const onCreateForm = staffOnCreateForm(req, id)
  if (onCreateForm !== null) return onCreateForm
  const courseId = relId(doc?.course)
  if (!courseId) return false
  return (await managesCourse(req, courseId)) || (await isEnrolled(req, courseId))
}

/** Для create: курс у вхідних даних має належати поточному викладачу; суперадміну дозволено будь-який. */
export const ownsCourseInData: Access = async ({ req, data }) => {
  if (isSuperAdmin(req.user)) return true
  if (!isAdmin(req.user)) return false
  // Без даних (наприклад, перевірка прав для адмінки) достатньо ролі.
  if (!data?.course) return true
  return managesCourse(req, data.course)
}

/** Для read/update/delete дочірніх колекцій: суперадміну все, викладачу лише документи власних курсів. */
export const ownCourseChildren: Access = ({ req }) => {
  if (isSuperAdmin(req.user)) return true
  if (!req.user || !isAdmin(req.user)) return false
  return { 'course.owner': { equals: req.user.id } }
}

/**
 * Опубліковане бачать усі, власник бачить і чернетки, суперадмін бачить усе.
 * `prefix` — шлях до курсу: '' для самих курсів, 'course.' для уроків і тестів.
 */
export const publishedOrOwnCourse =
  (prefix: '' | 'course.'): Access =>
  ({ req }) => {
    if (isSuperAdmin(req.user)) return true
    const published: Where = { [`${prefix}status`]: { equals: 'published' } }
    if (!req.user || !isAdmin(req.user)) return published
    const own: Where = { [`${prefix}owner`]: { equals: req.user.id } }
    return { or: [published, own] }
  }

/**
 * Списки в адмінці: викладач бачить лише свої курси та їхні документи.
 * `prefix` — шлях до курсу: '' для самих курсів, 'course.' для решти.
 */
export const ownCoursesBaseFilter =
  (prefix: '' | 'course.'): BaseFilter =>
  ({ req }) =>
    req.user && isAdmin(req.user) ? { [`${prefix}owner`]: { equals: req.user.id } } : null

/**
 * Вибір курсу в полях: викладачу пропонуються лише його курси. Payload перевіряє
 * `filterOptions` і під час збереження, тому студентів і запити без користувача
 * (seed, Local API) не обмежуємо: їхні права вирішує access.
 */
export const ownCourseOptions =
  (prefix: '' | 'course.'): FilterOptions =>
  ({ user }) =>
    user?.role === 'admin' ? { [`${prefix}owner`]: { equals: user.id } } : true
