'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { Check, Plus, Trash2, X } from 'lucide-react'
import { useEffect } from 'react'
import { useFieldArray, useForm, useWatch, type Control, type UseFormReturn } from 'react-hook-form'

import { FormAlert } from '@/components/forms/form-alert'
import { SubmitButton } from '@/components/forms/submit-button'
import type { ActionResult, FormProps } from '@/components/forms/types'
import { useSubmitFlow } from '@/components/forms/use-submit-flow'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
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
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import {
  blankQuestion,
  DEFAULT_PASSING_SCORE,
  MAX_OPTIONS,
  MIN_OPTIONS,
  removeOption,
  quizSchema,
  type QuizInput,
  type QuizOutput,
} from '@/lib/validation/quiz'

const MESSAGE = 'text-[13px] font-medium text-destructive'

type QuizForm = UseFormReturn<QuizInput, unknown, QuizOutput>

// shadcn's FormField is typed Control<V, any, V>; with a transforming resolver the output type
// differs, so the control is widened once here.
const inputControl = (form: QuizForm) => form.control as unknown as Control<QuizInput>

type QuestionProps = {
  form: QuizForm
  index: number
  disabled: boolean
  /** Re-validate immediately when the right answer changes. */
  validateOnPick: boolean
  onRemove: () => void
  onRemoveOption: (optionIndex: number) => void
}

function QuestionCard({
  form,
  index,
  disabled,
  validateOnPick,
  onRemove,
  onRemoveOption,
}: QuestionProps) {
  const n = index + 1
  const options = useWatch({ control: form.control, name: `questions.${index}.options` }) ?? []
  const count = options.length
  const optionsPath = `questions.${index}.options` as const

  const addOption = () =>
    form.setValue(optionsPath, [...form.getValues(optionsPath), { text: '' }], {
      shouldDirty: true,
    })

  return (
    <div
      role="group"
      aria-label={`Питання ${n}`}
      className="flex min-w-0 flex-col gap-3 rounded-[10px] border p-3.5"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[13px] font-semibold text-muted-foreground">Питання {n}</span>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={`Видалити питання ${n}`}
          disabled={disabled}
          onClick={onRemove}
        >
          <Trash2 />
        </Button>
      </div>
      <FormField
        control={inputControl(form)}
        name={`questions.${index}.text`}
        render={({ field }) => (
          <FormItem>
            <FormLabel>Текст питання</FormLabel>
            <FormControl>
              <Input
                placeholder="Напр., Яка функція виводить текст на екран?"
                disabled={disabled}
                {...field}
              />
            </FormControl>
            <FormMessage className={MESSAGE} />
          </FormItem>
        )}
      />
      <FormField
        control={inputControl(form)}
        name={`questions.${index}.correct`}
        render={({ field, fieldState }) => (
          <FormItem className="gap-1.5">
            <span
              id={`quiz-${index}-options`}
              data-error={!!fieldState.error}
              className="text-sm leading-none font-medium data-[error=true]:text-destructive"
            >
              Варіанти · позначте правильний
            </span>
            <RadioGroup
              aria-labelledby={`quiz-${index}-options`}
              value={field.value === null ? '' : String(field.value)}
              disabled={disabled}
              className="gap-1.5"
              onValueChange={(v) =>
                form.setValue(`questions.${index}.correct`, Number(v), {
                  shouldDirty: true,
                  shouldValidate: validateOnPick,
                })
              }
            >
              {options.map((_, j) => (
                <FormField
                  key={j}
                  control={inputControl(form)}
                  name={`questions.${index}.options.${j}.text`}
                  render={({ field: optionField }) => (
                    <FormItem className="gap-1">
                      <div className="flex items-center gap-1">
                        <span className="flex size-8 shrink-0 items-center justify-center">
                          <RadioGroupItem
                            value={String(j)}
                            aria-label={`Правильна відповідь: варіант ${j + 1}`}
                            aria-invalid={!!fieldState.error}
                          />
                        </span>
                        <FormControl>
                          <Input
                            aria-label={`Варіант ${j + 1}`}
                            placeholder={`Варіант ${j + 1}`}
                            className="min-w-0 flex-1"
                            disabled={disabled}
                            {...optionField}
                          />
                        </FormControl>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Видалити варіант ${j + 1}`}
                          title={count <= MIN_OPTIONS ? 'Мінімум 2 варіанти' : undefined}
                          disabled={disabled || count <= MIN_OPTIONS}
                          onClick={() => onRemoveOption(j)}
                        >
                          <X />
                        </Button>
                      </div>
                      <FormMessage className={`${MESSAGE} pl-9`} />
                    </FormItem>
                  )}
                />
              ))}
            </RadioGroup>
            <FormMessage className={MESSAGE} />
          </FormItem>
        )}
      />
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="text-primary"
          disabled={disabled || count >= MAX_OPTIONS}
          onClick={addOption}
        >
          <Plus />
          Додати варіант
        </Button>
        {count >= MAX_OPTIONS ? (
          <span className="text-[13px] text-muted-foreground">Максимум 5 варіантів</span>
        ) : count <= MIN_OPTIONS ? (
          <span className="text-[13px] text-muted-foreground">Мінімум 2 варіанти</span>
        ) : null}
      </div>
    </div>
  )
}

export function QuizEditorForm({
  onSubmit,
  defaultValues,
  preview,
}: Omit<FormProps<QuizInput>, 'onSubmit'> & {
  onSubmit: (values: QuizOutput) => Promise<ActionResult>
}) {
  const flow = useSubmitFlow({ preview })
  const form = useForm<QuizInput, unknown, QuizOutput>({
    resolver: zodResolver(quizSchema),
    // The «errors» preview has not been submitted, yet edits must re-validate.
    mode: preview === 'errors' ? 'onChange' : 'onSubmit',
    defaultValues: {
      passingScore: String(DEFAULT_PASSING_SCORE),
      questions: [blankQuestion()],
      ...defaultValues,
    },
  })
  const { fields, append, remove, update } = useFieldArray({
    control: form.control,
    name: 'questions',
  })

  useEffect(() => {
    if (preview === 'errors') void form.trigger()
    // The preview is a mount-time seed only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const pending = flow.status === 'submitting'
  const saved = flow.status === 'success'
  const submit = form.handleSubmit((values) => flow.run(() => onSubmit(values)))
  const listError =
    form.formState.errors.questions?.root?.message ?? form.formState.errors.questions?.message
  const validateOnPick = form.formState.isSubmitted || preview === 'errors'

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Тест курсу</CardTitle>
        <CardDescription>
          Студенти бачать питання без позначки правильної відповіді.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form method="post" onSubmit={submit} noValidate className="flex flex-col gap-[18px]">
            {flow.error ? (
              <FormAlert
                title="Не вдалося зберегти тест"
                description="Сервер не відповів. Питання лишились у формі — спробуйте ще раз."
              />
            ) : null}
            <FormField
              control={inputControl(form)}
              name="passingScore"
              render={({ field, fieldState }) => (
                <FormItem>
                  <FormLabel>Прохідний бал</FormLabel>
                  <div className="flex items-center gap-2">
                    <FormControl>
                      <Input
                        inputMode="numeric"
                        className="w-[88px]"
                        disabled={pending}
                        {...field}
                      />
                    </FormControl>
                    <span className="text-sm text-muted-foreground">%</span>
                  </div>
                  <FormMessage className={MESSAGE} />
                  {fieldState.error ? null : (
                    <FormDescription>
                      Від 1 до 100. Зараховується найкраща спроба студента.
                    </FormDescription>
                  )}
                </FormItem>
              )}
            />
            <div className="flex flex-col gap-3">
              <p className="text-sm leading-none font-medium">Питання · {fields.length}</p>
              {fields.map((item, i) => (
                <QuestionCard
                  key={item.id}
                  form={form}
                  index={i}
                  disabled={pending}
                  validateOnPick={validateOnPick}
                  onRemove={() => remove(i)}
                  onRemoveOption={(j) =>
                    update(i, removeOption(form.getValues(`questions.${i}`), j))
                  }
                />
              ))}
              {fields.length === 0 ? (
                <div
                  className={`rounded-[10px] border border-dashed p-5 text-center text-sm text-muted-foreground ${listError ? 'border-destructive' : ''}`}
                >
                  Питань ще немає
                </div>
              ) : null}
              <Button
                type="button"
                variant="outline"
                className="w-full border-dashed"
                disabled={pending}
                onClick={() => append(blankQuestion())}
              >
                <Plus />
                Додати питання
              </Button>
              {listError ? <p className={MESSAGE}>{listError}</p> : null}
            </div>
            <div className="flex flex-wrap items-center justify-end gap-3 border-t pt-4">
              {saved ? (
                <span className="mr-auto inline-flex items-center gap-1.5 text-[13px] font-medium text-success-soft-foreground">
                  <Check className="size-3.5" aria-hidden />
                  Тест збережено
                </span>
              ) : null}
              <SubmitButton pending={pending} pendingLabel="Зберігаємо…" className="w-auto">
                Зберегти тест
              </SubmitButton>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  )
}
