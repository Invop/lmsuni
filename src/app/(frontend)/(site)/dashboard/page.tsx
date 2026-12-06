import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { isStaff } from '@/access'
import { StudentDashboard } from '@/components/student-dashboard'
import { getStudentCourses } from '@/lib/data/dashboard'
import { getPayloadClient } from '@/lib/data/payload'
import { getCurrentUser } from '@/lib/data/session'
import { routes } from '@/lib/routes'

export const metadata: Metadata = { title: 'Мої курси' }

export default async function DashboardPage() {
  const user = await getCurrentUser()
  if (!user) redirect(routes.login)
  if (isStaff(user)) redirect(routes.teacherHome)

  const payload = await getPayloadClient()
  return <StudentDashboard cards={await getStudentCourses(payload, user)} />
}
