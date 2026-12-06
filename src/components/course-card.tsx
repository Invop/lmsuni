import { ArrowRight, BookOpen, Check, User } from 'lucide-react'
import Link from 'next/link'

import { Badge } from '@/components/ui/badge'
import { buttonVariants } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import type { TestStatus } from '@/lib/course-facts'
import { LESSON_FORMS, LESSON_OF_FORMS, countUk, formatPercent, pluralUk } from '@/lib/format'
import { cn } from 'cn'

type CardBase = {
  href: string
  title: string
  description: string
  teacherName: string
  lessonCount: number
}

const SHELL =
  'flex min-h-[224px] flex-col gap-3 rounded-xl border bg-white p-6 text-foreground shadow-xs transition-colors hover:border-primary/40'

function CardHead({ title, description, teacherName }: Omit<CardBase, 'href' | 'lessonCount'>) {
  return (
    <>
      <div className="flex flex-col gap-2">
        <h3 className="line-clamp-2 min-h-12 text-base font-semibold">{title}</h3>
        <p className="line-clamp-2 h-10 text-sm text-muted-foreground">{description}</p>
      </div>
      {teacherName !== '' && (
        <div className="flex items-center gap-2 text-sm text-zinc-700">
          <User aria-hidden="true" className="size-4 text-zinc-400" />
          <span>{teacherName}</span>
        </div>
      )}
    </>
  )
}

export function ProgressBlock({
  progress,
  label = 'Прогрес',
}: {
  progress: number
  label?: string
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex justify-between text-[13px] leading-5">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-semibold">{formatPercent(progress)}</span>
      </div>
      <Progress value={progress} aria-label={label} className="h-2 bg-primary/15" />
    </div>
  )
}

export function CourseCard({
  href,
  title,
  description,
  teacherName,
  lessonCount,
  hasTest,
  progress,
}: CardBase & { hasTest: boolean; progress: number | null }) {
  return (
    <Link href={href} className={cn(SHELL, 'h-full')}>
      <CardHead title={title} description={description} teacherName={teacherName} />
      <div className="mt-auto flex flex-col gap-3">
        <div className="flex min-h-[22px] items-center justify-between gap-2 border-t border-zinc-100 pt-3">
          <span className="flex items-center gap-1.5 text-[13px] leading-5 text-muted-foreground">
            <BookOpen aria-hidden="true" className="size-3.5" />
            {countUk(lessonCount, LESSON_FORMS)}
          </span>
          <span className="flex items-center gap-1.5">
            {hasTest && <Badge variant="secondary">Тест</Badge>}
            {progress === 0 && (
              <Badge className="bg-primary/10 text-primary">
                <Check aria-hidden="true" />
                Ви записані
              </Badge>
            )}
          </span>
        </div>
        {progress !== null && progress > 0 && <ProgressBlock progress={progress} />}
      </div>
    </Link>
  )
}

function TestLine({ test }: { test: { status: TestStatus; bestScore: number | null } }) {
  if (test.status === 'not-attempted') return <span>Тест: спроб не було</span>
  const passed = test.status === 'passed'
  return (
    <>
      <span>Тест {formatPercent(test.bestScore ?? 0)}</span>
      <Badge variant={passed ? 'success' : 'destructive'}>
        {passed ? 'Складено' : 'Не складено'}
      </Badge>
    </>
  )
}

export function ContinueCourseCard({
  href,
  title,
  description,
  teacherName,
  lessonCount,
  completedCount,
  progress,
  test,
}: CardBase & {
  completedCount: number
  progress: number
  test: { status: TestStatus; bestScore: number | null } | null
}) {
  return (
    <Link href={href} className={cn(SHELL, 'h-full')}>
      <CardHead title={title} description={description} teacherName={teacherName} />
      <div className="mt-auto flex flex-col gap-3">
        <ProgressBlock progress={progress} />
        <div className="flex items-center justify-between gap-3 text-[13px] leading-5 text-zinc-600">
          <span>{`Пройдено ${completedCount} з ${lessonCount} ${pluralUk(lessonCount, LESSON_OF_FORMS)}`}</span>
          {test && (
            <span className="flex items-center gap-2">
              <TestLine test={test} />
            </span>
          )}
        </div>
        <span className={cn(buttonVariants(), 'self-start')}>
          Продовжити
          <ArrowRight aria-hidden="true" />
        </span>
      </div>
    </Link>
  )
}
