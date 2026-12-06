import type { Payload } from 'payload'

import { filterByTitle, paginate } from '@/lib/catalog'
import { toCatalogCard, type CatalogCard } from '@/lib/data/mappers'
import type { Enrollment, User } from '@/payload-types'

export type CatalogPage = {
  query: string
  cards: CatalogCard[]
  page: number
  totalPages: number
  total: number
  catalogEmpty: boolean
}

export async function getCatalog(
  payload: Payload,
  user: User | null,
  params: { q: string; page: number },
): Promise<CatalogPage> {
  // Статус фільтруємо явно: власнику доступ віддав би і його чернетки.
  const { docs: courses } = await payload.find({
    collection: 'courses',
    where: { status: { equals: 'published' } },
    sort: 'createdAt',
    pagination: false,
    depth: 1,
    // Уроки читаємо всі: `defaultLimit` join-а (100) — це розмір сторінки в адмінці.
    joins: { students: false, lessons: { limit: 0 } },
    overrideAccess: false,
    user,
  })

  // Записи читаємо лише студенту: гостю вони недоступні, а запис колишнього студента,
  // який став викладачем, прогресу в каталозі не дає.
  const enrollments = new Map<number, Enrollment>()
  if (user?.role === 'user') {
    const { docs } = await payload.find({
      collection: 'enrollments',
      // Явно за користувачем: викладач бачить записи студентів своїх курсів.
      where: { user: { equals: user.id } },
      pagination: false,
      // depth 0: вкладений курс інакше завантажив би усі свої join-и, зокрема students.
      depth: 0,
      overrideAccess: false,
      user,
    })
    for (const enrollment of docs) {
      const course = enrollment.course
      enrollments.set(typeof course === 'object' ? course.id : course, enrollment)
    }
  }

  const query = params.q.trim()
  const { items, page, totalPages, total } = paginate(filterByTitle(courses, query), params.page)
  return {
    query,
    cards: items.map((course) => toCatalogCard(course, enrollments.get(course.id))),
    page,
    totalPages,
    total,
    catalogEmpty: courses.length === 0,
  }
}
