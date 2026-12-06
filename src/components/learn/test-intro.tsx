import { Badge } from '@/components/ui/badge'
import { countUk, formatPercent, QUESTION_FORMS } from '@/lib/format'
import { isTestPassed } from '@/lib/progress'

export function TestIntro({
  questionCount,
  passingScore,
  bestScore,
  hideBest = false,
}: {
  questionCount: number
  passingScore: number
  bestScore: number | null
  hideBest?: boolean
}) {
  return (
    <header className="flex flex-col gap-2">
      <h1 className="text-3xl font-bold tracking-tight text-balance">Підсумковий тест</h1>
      <p className="text-sm text-muted-foreground">
        {countUk(questionCount, QUESTION_FORMS)} · прохідний бал {formatPercent(passingScore)}
      </p>
      {!hideBest && (
        <p className="flex flex-wrap items-center gap-2 text-sm">
          {bestScore === null ? (
            'Спроб ще не було'
          ) : (
            <>
              <span>
                Кращий результат: <strong>{formatPercent(bestScore)}</strong>
              </span>
              {isTestPassed(bestScore, passingScore) ? (
                <Badge variant="success">Складено</Badge>
              ) : (
                <Badge variant="destructive">Не складено</Badge>
              )}
            </>
          )}
        </p>
      )}
    </header>
  )
}
