import type { FieldHook, PayloadRequest } from 'payload'

import { isAdmin, isCourseOwner, relId, requestCached } from '@/access'
import { computeProgress, isTestPassed } from '@/lib/progress'

type CourseStats = { lessonIds: number[]; passingScore: number | null }

/** Уроки курсу і прохідний бал його тесту: два запити на курс за час одного запиту. */
export const courseStats = (req: PayloadRequest, courseId: number): Promise<CourseStats> =>
  requestCached(req, `stats:${courseId}`, async () => {
    const [lessons, tests] = await Promise.all([
      req.payload.find({
        collection: 'lessons',
        where: { course: { equals: courseId } },
        pagination: false,
        depth: 0,
        select: {},
        overrideAccess: true,
        req,
      }),
      req.payload.find({
        collection: 'tests',
        where: { course: { equals: courseId } },
        limit: 1,
        depth: 0,
        select: { passingScore: true },
        overrideAccess: true,
        req,
      }),
    ])
    return {
      lessonIds: lessons.docs.map((lesson) => lesson.id),
      passingScore: tests.docs[0]?.passingScore ?? null,
    }
  })

/**
 * Віртуальне «Прогрес, %» запису. Рахується лише для власника курсу;
 * студент, гість і чужий викладач не отримують ні значення, ні запитів до БД.
 */
export const enrollmentProgress: FieldHook = async ({ req, siblingData }) => {
  if (!isAdmin(req.user)) return undefined
  const courseId = relId(siblingData?.course)
  if (!courseId || !(await isCourseOwner(req, courseId))) return undefined

  const { lessonIds, passingScore } = await courseStats(req, Number(courseId))
  const completed = (siblingData.completedLessons ?? []) as Parameters<typeof relId>[0][]
  return computeProgress({
    lessonIds,
    completedLessonIds: completed.map((lesson) => relId(lesson)!),
    hasTest: passingScore !== null,
    testPassed: passingScore !== null && isTestPassed(siblingData.bestTestScore, passingScore),
  })
}
