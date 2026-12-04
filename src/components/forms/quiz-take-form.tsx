'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'

import { FormAlert } from '@/components/forms/form-alert'
import { SubmitButton } from '@/components/forms/submit-button'
import type { ActionResult, FormPreview } from '@/components/forms/types'
import { useSubmitFlow } from '@/components/forms/use-submit-flow'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { formatPercent } from '@/lib/format'
import { answersSchema } from '@/lib/validation/quiz-take'

export type QuizTakeQuestion = {
  id: string
  text: string
  options: { id: string; text: string }[]
}

export type QuizAttemptResult = { score: number; correct: number; total: number }

type Values = { answers: string[] }

export function QuizTakeForm({
  questions,
  passingScore,
  bestScore,
  courseHref,
  onSubmit,
  defaultAnswers,
  preview,
  previewResult,
}: {
  questions: QuizTakeQuestion[]
  passingScore: number
  bestScore: number | null
  courseHref: string
  onSubmit: (
    answers: { questionId: string; optionId: string }[],
  ) => Promise<ActionResult<never, QuizAttemptResult>>
  defaultAnswers?: (string | null)[]
  preview?: FormPreview
  previewResult?: QuizAttemptResult
}) {
  const flow = useSubmitFlow({ preview })
  const [result, setResult] = useState<QuizAttemptResult | null>(previewResult ?? null)
  // Best score carried over from earlier attempts made on this page.
  const [startBest, setStartBest] = useState(bestScore)
  const form = useForm<Values>({
    resolver: zodResolver(answersSchema(questions.length)),
    mode: preview === 'errors' ? 'onChange' : 'onSubmit',
    defaultValues: {
      answers: questions.map((_, i) => defaultAnswers?.[i] ?? ''),
    },
  })

  useEffect(() => {
    if (preview === 'errors') void form.trigger()
    // The preview is a mount-time seed only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const answers = useWatch({ control: form.control, name: 'answers' })
  const answered = answers.filter(Boolean).length
  const fieldErrors = form.formState.errors.answers
  const missing = Array.isArray(fieldErrors) ? fieldErrors.filter(Boolean).length : 0
  const pending = flow.status === 'submitting'

  if (flow.status === 'success' && result) {
    const best = Math.max(startBest ?? 0, result.score)
    const passed = best >= passingScore
    const retry = () => {
      setStartBest(best)
      setResult(null)
      form.reset({ answers: questions.map(() => '') })
      flow.reset()
    }
    return (
      <Card className="items-center gap-3.5 px-6 py-7 text-center">
        <p className="text-sm text-muted-foreground">Ваш результат</p>
        <p className="text-[64px] leading-none font-bold tabular-nums">
          {formatPercent(result.score)}
        </p>
        {passed ? (
          <Badge variant="success">Складено</Badge>
        ) : (
          <Badge variant="destructive">Не складено</Badge>
        )}
        <p className="text-sm text-muted-foreground">
          Правильних відповідей: {result.correct} з {result.total} · прохідний бал{' '}
          {formatPercent(passingScore)}
        </p>
        <p className="text-sm text-muted-foreground">
          Кращий результат:{' '}
          <span className="font-semibold text-foreground">{formatPercent(best)}</span>
        </p>
        <div className="mt-1 flex flex-wrap justify-center gap-2">
          <Button type="button" variant="outline" onClick={retry}>
            Пройти ще раз
          </Button>
          <Button asChild>
            <Link href={courseHref}>До курсу</Link>
          </Button>
        </div>
      </Card>
    )
  }

  const submit = form.handleSubmit(async (values) => {
    const res = await flow.run(() =>
      onSubmit(values.answers.map((optionId, i) => ({ questionId: questions[i].id, optionId }))),
    )
    if (res?.ok) setResult({ score: res.score, correct: res.correct, total: res.total })
  })

  return (
    <form method="post" onSubmit={submit} noValidate className="flex flex-col gap-3.5">
      {questions.map((q, i) => {
        const error = Array.isArray(fieldErrors) ? fieldErrors[i]?.message : undefined
        const headingId = `quiz-q-${q.id}`
        return (
          <Card
            key={q.id}
            className={
              error ? 'gap-2.5 border-destructive p-4 ring-3 ring-destructive/12' : 'gap-2.5 p-4'
            }
          >
            <h3 id={headingId} className="text-[15px] font-semibold">
              <span className={error ? 'text-destructive' : 'text-muted-foreground'}>{i + 1}.</span>{' '}
              {q.text}
            </h3>
            <RadioGroup
              aria-labelledby={headingId}
              aria-invalid={error ? 'true' : undefined}
              value={answers[i] ?? ''}
              disabled={pending}
              onValueChange={(v) =>
                form.setValue(`answers.${i}`, v, {
                  shouldValidate: form.formState.isSubmitted || preview === 'errors',
                })
              }
              className="gap-2"
            >
              {q.options.map((o) => (
                <label
                  key={o.id}
                  className={`flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-lg border px-3 text-sm has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-primary/5 ${
                    pending ? 'cursor-not-allowed opacity-70' : ''
                  }`}
                >
                  <RadioGroupItem value={o.id} aria-invalid={error ? 'true' : undefined} />
                  {o.text}
                </label>
              ))}
            </RadioGroup>
            {error ? <p className="text-[13px] font-medium text-destructive">{error}</p> : null}
          </Card>
        )
      })}
      {missing > 0 ? (
        <FormAlert
          title={`Без відповіді: ${missing}`}
          description="Дайте відповідь на підсвічені питання, щоб завершити тест."
        />
      ) : null}
      {flow.error ? (
        <FormAlert
          title="Не вдалося надіслати відповіді"
          description="Ваші відповіді збережено на сторінці. Перевірте з'єднання й надішліть ще раз."
        />
      ) : null}
      <div className="flex items-center justify-between gap-4">
        <span className="text-sm text-muted-foreground">
          Відповіли: {answered} з {questions.length}
        </span>
        <SubmitButton pending={pending} pendingLabel="Перевіряємо…" className="w-auto">
          Завершити тест
        </SubmitButton>
      </div>
    </form>
  )
}
