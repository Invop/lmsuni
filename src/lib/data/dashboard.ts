import type { Payload } from 'payload'

import { relId } from '@/access'
import { toDashboardCard, type DashboardCard } from '@/lib/data/mappers'
import type { User } from '@/payload-types'

export async function getStudentCourses(payload: Payload, user: User): Promise<DashboardCard[]> {
  const { docs: enrollments } = await payload.find({
    collection: 'enrollments',
    where: { user: { equals: user.id } },
    sort: '-updatedAt',
    pagination: false,
    depth: 0,
    overrideAccess: false,
    user,
  })
  if (enrollments.length === 0) return []

  // Join-поля (уроки, тест) Payload заповнює лише в документах верхнього рівня,
  // тому курси читаємо окремим запитом, а не через depth запису.
  const { docs: courses } = await payload.find({
    collection: 'courses',
    where: { id: { in: enrollments.map((e) => relId(e.course)!) } },
    pagination: false,
    depth: 1,
    // Уроки читаємо всі: `defaultLimit` join-а (100) — це розмір сторінки в адмінці.
    joins: { students: false, lessons: { limit: 0 } },
    overrideAccess: false,
    user,
  })
  const byId = new Map(courses.map((course) => [course.id, course]))

  // Курс, що став недоступним (знятий з публікації), пропускаємо.
  return enrollments.flatMap((enrollment) => {
    const course = byId.get(Number(relId(enrollment.course)))
    return course ? [toDashboardCard({ ...enrollment, course })] : []
  })
}
