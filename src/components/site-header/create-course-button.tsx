import { Plus } from 'lucide-react'
import Link from 'next/link'

import { Button } from '@/components/ui/button'
import { routes } from '@/lib/routes'

export function CreateCourseButton() {
  return (
    <Button asChild>
      <Link href={routes.courseCreate}>
        <Plus aria-hidden="true" />
        Створити курс
      </Link>
    </Button>
  )
}
