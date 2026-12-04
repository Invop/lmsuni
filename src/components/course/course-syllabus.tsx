import { FileText, ListChecks, Lock, Video } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import type { CourseDetail } from '@/lib/data/course'

function LockIcon() {
  return (
    <Lock role="img" aria-label="Доступно після запису" className="size-4 shrink-0 text-zinc-400" />
  )
}

export function CourseSyllabus({
  lessons,
  test,
  summary,
  testLine,
  locked,
}: {
  lessons: CourseDetail['lessons']
  test: CourseDetail['test']
  summary: string
  testLine: string | null
  locked: boolean
}) {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="text-[22px] font-semibold tracking-tight">Програма курсу</h2>
        <span className="text-sm text-muted-foreground">{summary}</span>
      </div>
      <ol className="overflow-hidden rounded-xl border">
        {lessons.map((lesson, index) => (
          <li
            key={lesson.id}
            className="flex items-center gap-4 border-b border-zinc-100 px-5 py-3.5"
          >
            <span className="w-6 shrink-0 text-sm text-muted-foreground tabular-nums">
              {index + 1}
            </span>
            <span className="min-w-0 flex-1 text-[15px]">{lesson.title}</span>
            <span className="flex w-[76px] shrink-0 items-center gap-1.5 text-[13px] text-muted-foreground">
              {lesson.type === 'video' ? (
                <>
                  <Video aria-hidden="true" className="size-4" />
                  Відео
                </>
              ) : (
                <>
                  <FileText aria-hidden="true" className="size-4" />
                  Текст
                </>
              )}
            </span>
            {locked && <LockIcon />}
          </li>
        ))}
        {test && (
          <li className="flex items-center gap-4 bg-zinc-50 px-5 py-4">
            <span className="flex w-6 shrink-0 text-primary">
              <ListChecks aria-hidden="true" className="size-[18px]" />
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="text-[15px] font-medium">Підсумковий тест</span>
              {testLine && <span className="text-[13px] text-muted-foreground">{testLine}</span>}
            </span>
            <span className="w-[76px] shrink-0">
              <Badge variant="secondary">Тест</Badge>
            </span>
            {locked && <LockIcon />}
          </li>
        )}
      </ol>
    </section>
  )
}
