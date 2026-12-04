'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { Bold, FileText, Heading, Italic, Link, List, Video } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { useForm, useWatch } from 'react-hook-form'

import { FormAlert } from '@/components/forms/form-alert'
import { SubmitButton } from '@/components/forms/submit-button'
import type { FormProps } from '@/components/forms/types'
import { useSubmitFlow } from '@/components/forms/use-submit-flow'
import { Button } from '@/components/ui/button'
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { applyMarkdown, type MarkdownAction } from '@/lib/markdown-toolbar'
import { lessonSchema, type LessonValues } from '@/lib/validation/lesson'
import { parseVideoUrl } from '@/lib/video'

const MESSAGE = 'text-[13px] font-medium text-destructive'

const TOOLS: { action: MarkdownAction; label: string; Icon: typeof Bold }[] = [
  { action: 'heading', label: 'Заголовок', Icon: Heading },
  { action: 'bold', label: 'Жирний', Icon: Bold },
  { action: 'italic', label: 'Курсив', Icon: Italic },
  { action: 'list', label: 'Список', Icon: List },
  { action: 'link', label: 'Посилання', Icon: Link },
]

export function LessonForm({
  onSubmit,
  defaultValues,
  preview,
  onCancel,
}: FormProps<LessonValues> & { onCancel?: () => void }) {
  const flow = useSubmitFlow({ preview })
  const form = useForm<LessonValues>({
    resolver: zodResolver(lessonSchema),
    // The «errors» preview has not been submitted, yet edits must re-validate.
    mode: preview === 'errors' ? 'onChange' : 'onSubmit',
    defaultValues: {
      title: '',
      type: 'text',
      body: '',
      videoUrl: '',
      videoDescription: '',
      ...defaultValues,
    },
  })
  const bodyRef = useRef<HTMLTextAreaElement | null>(null)

  useEffect(() => {
    if (preview === 'errors') void form.trigger()
    // The preview is a mount-time seed only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const pending = flow.status === 'submitting'
  const type = useWatch({ control: form.control, name: 'type' })
  const videoUrl = useWatch({ control: form.control, name: 'videoUrl' })
  const video = parseVideoUrl(videoUrl)
  const submit = form.handleSubmit((values) => flow.run(() => onSubmit(values)))

  const format = (action: MarkdownAction) => {
    const el = bodyRef.current
    if (!el) return
    const { text, sel } = applyMarkdown(
      el.value,
      { start: el.selectionStart, end: el.selectionEnd },
      action,
    )
    form.setValue('body', text, {
      shouldDirty: true,
      shouldValidate: form.formState.isSubmitted,
    })
    requestAnimationFrame(() => {
      el.focus()
      el.setSelectionRange(sel.start, sel.end)
    })
  }

  return (
    <Form {...form}>
      <form method="post" onSubmit={submit} noValidate className="flex flex-col">
        <div className="flex flex-col gap-[18px] p-6">
          {flow.error ? (
            <FormAlert
              title="Не вдалося зберегти урок"
              description="Сервер не відповів. Введене лишилось у формі — спробуйте ще раз."
            />
          ) : null}
          <FormField
            control={form.control}
            name="title"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Назва</FormLabel>
                <FormControl>
                  <Input placeholder="Напр., Робота з файлами CSV" disabled={pending} {...field} />
                </FormControl>
                <FormMessage className={MESSAGE} />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="type"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Тип уроку</FormLabel>
                <Tabs value={field.value} onValueChange={field.onChange}>
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="text" disabled={pending}>
                      <FileText /> Текст
                    </TabsTrigger>
                    <TabsTrigger value="video" disabled={pending}>
                      <Video /> Відео
                    </TabsTrigger>
                  </TabsList>
                </Tabs>
              </FormItem>
            )}
          />
          {type === 'text' ? (
            <FormField
              control={form.control}
              name="body"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Текст уроку</FormLabel>
                  <div className="overflow-hidden rounded-md border bg-background has-[[aria-invalid=true]]:border-destructive">
                    <div
                      role="toolbar"
                      aria-label="Форматування"
                      className="flex gap-0.5 border-b bg-zinc-50 p-1"
                    >
                      {TOOLS.map(({ action, label, Icon }) => (
                        <Button
                          key={action}
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          aria-label={label}
                          disabled={pending}
                          onClick={() => format(action)}
                        >
                          <Icon />
                        </Button>
                      ))}
                    </div>
                    <FormControl>
                      <Textarea
                        placeholder="Пишіть текст уроку. Заголовки, списки й посилання — з панелі вгорі."
                        className="h-[150px] rounded-none border-0 shadow-none focus-visible:ring-0"
                        disabled={pending}
                        {...field}
                        ref={(el) => {
                          field.ref(el)
                          bodyRef.current = el
                        }}
                      />
                    </FormControl>
                  </div>
                  <FormMessage className={MESSAGE} />
                </FormItem>
              )}
            />
          ) : (
            <>
              <FormField
                control={form.control}
                name="videoUrl"
                render={({ field, fieldState }) => (
                  <FormItem>
                    <FormLabel>Посилання на відео</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="https://www.youtube.com/watch?v=…"
                        disabled={pending}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage className={MESSAGE} />
                    {fieldState.error ? null : (
                      <FormDescription>YouTube або Vimeo.</FormDescription>
                    )}
                    {video ? (
                      <div className="mt-1 aspect-video overflow-hidden rounded-lg bg-zinc-900">
                        <iframe
                          title="Прев'ю відео"
                          src={video.embedUrl}
                          allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                          allowFullScreen
                          loading="lazy"
                          className="size-full border-0"
                        />
                      </div>
                    ) : (
                      <div className="mt-1 flex aspect-video flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed p-3 text-center text-[13px] text-muted-foreground">
                        <Video className="size-5" />
                        Тут з&apos;явиться прев&apos;ю плеєра
                      </div>
                    )}
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="videoDescription"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      Опис{' '}
                      <span className="font-normal text-muted-foreground">
                        (необов&apos;язково)
                      </span>
                    </FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Що подивитися уважно, посилання на матеріали"
                        disabled={pending}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage className={MESSAGE} />
                  </FormItem>
                )}
              />
            </>
          )}
        </div>
        <div className="flex flex-wrap justify-end gap-2 border-t px-6 py-4">
          <Button type="button" variant="outline" onClick={onCancel}>
            Скасувати
          </Button>
          <SubmitButton pending={pending} pendingLabel="Зберігаємо…" className="w-auto">
            Додати урок
          </SubmitButton>
        </div>
      </form>
    </Form>
  )
}
