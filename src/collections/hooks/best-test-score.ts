import type { PayloadRequest } from 'payload'

/**
 * Перераховує «Кращий результат тесту» запису після видалення спроб (хук `afterOperation` колекції `test-attempts`): найвищий
 * `score` серед решти спроб, а коли їх не лишилось, `null`. Без запису нічого не робить.
 */
export const recomputeBestTestScore = async (
  req: PayloadRequest,
  userId: number,
  courseId: number,
): Promise<void> => {
  const { docs: enrollments } = await req.payload.find({
    collection: 'enrollments',
    where: { and: [{ user: { equals: userId } }, { course: { equals: courseId } }] },
    limit: 1,
    depth: 0,
    overrideAccess: true,
    req,
  })
  const enrollment = enrollments[0]
  if (!enrollment) return

  const { docs: best } = await req.payload.find({
    collection: 'test-attempts',
    where: { and: [{ user: { equals: userId } }, { course: { equals: courseId } }] },
    sort: '-score',
    limit: 1,
    depth: 0,
    overrideAccess: true,
    req,
  })
  const bestScore = best[0]?.score ?? null

  if ((enrollment.bestTestScore ?? null) === bestScore) return
  await req.payload.update({
    collection: 'enrollments',
    id: enrollment.id,
    data: { bestTestScore: bestScore },
    overrideAccess: true,
    req,
  })
}
