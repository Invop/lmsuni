'use client'

import { useFormContext } from 'react-hook-form'

import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'
import { COURSE_DESCRIPTION_MAX, type CourseValues } from '@/lib/validation/course'

const MESSAGE = 'text-[13px] font-medium text-destructive'

export function CourseFields({
  variant,
  disabled,
}: {
  variant: 'create' | 'edit'
  disabled?: boolean
}) {
  const form = useFormContext<CourseValues>()
  const create = variant === 'create'
  const length = (form.watch('description') ?? '').length

  return (
    <>
      <FormField
        control={form.control}
        name="title"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Назва</FormLabel>
            <FormControl>
              <Input
                placeholder={create ? 'Напр., Основи UX-дизайну' : undefined}
                disabled={disabled}
                {...field}
              />
            </FormControl>
            <FormMessage className={MESSAGE} />
          </FormItem>
        )}
      />
      <FormField
        control={form.control}
        name="description"
        render={({ field, fieldState }) => (
          <FormItem>
            <FormLabel>Опис</FormLabel>
            <FormControl>
              <Textarea
                placeholder={create ? 'Для кого курс і що студент вмітиме після нього' : undefined}
                disabled={disabled}
                className={create ? 'h-[120px]' : 'h-[140px]'}
                {...field}
              />
            </FormControl>
            <div className="flex items-start gap-3">
              <FormMessage className={MESSAGE} />
              {create && !fieldState.error ? (
                <p className="text-[13px] text-muted-foreground">Необов&apos;язково.</p>
              ) : null}
              <span
                className={cn(
                  'ml-auto text-xs whitespace-nowrap tabular-nums',
                  length > COURSE_DESCRIPTION_MAX ? 'text-destructive' : 'text-muted-foreground',
                )}
              >
                {length} / {COURSE_DESCRIPTION_MAX}
              </span>
            </div>
          </FormItem>
        )}
      />
    </>
  )
}
