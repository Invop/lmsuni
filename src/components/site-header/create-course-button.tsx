'use client'

import { Plus } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { toast } from 'sonner'

import { CreateCourseDialog } from '@/components/forms/create-course-dialog'
import { Button } from '@/components/ui/button'
import { createCourse } from '@/lib/api/courses'
import { routes } from '@/lib/routes'
import type { CourseValues } from '@/lib/validation/course'

export function CreateCourseButton() {
  const router = useRouter()
  const [open, setOpen] = useState(false)

  async function onSubmit(values: CourseValues) {
    const result = await createCourse(values)
    if (result.ok) {
      setOpen(false)
      toast.success('Курс створено як чернетку')
      router.push(routes.courseEditor(result.id))
    }
    return result
  }

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Plus />
        Створити курс
      </Button>
      <CreateCourseDialog open={open} onOpenChange={setOpen} onSubmit={onSubmit} />
    </>
  )
}
