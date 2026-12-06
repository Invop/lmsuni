import Link from 'next/link'

import { routes } from '@/lib/routes'

export function OwnerPreviewNote({ courseId, text }: { courseId: number; text: string }) {
  return (
    <p className="text-sm text-muted-foreground">
      {text}{' '}
      <Link href={routes.courseEditor(courseId)} className="text-primary underline">
        Редагувати в адмінці
      </Link>
    </p>
  )
}
