'use client'

import { CreateCourseForm } from '@/components/forms/create-course-form'
import type { FormProps } from '@/components/forms/types'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import type { CourseValues } from '@/lib/validation/course'

export function CreateCourseDialog({
  open,
  onOpenChange,
  onSubmit,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: FormProps<CourseValues>['onSubmit']
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-5 p-6 sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>Новий курс</DialogTitle>
          <DialogDescription>
            Курс створиться як чернетка. Опублікуєте, коли додасте уроки.
          </DialogDescription>
        </DialogHeader>
        <CreateCourseForm onSubmit={onSubmit} onCancel={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  )
}
