export type PluralForms = readonly [string, string, string]

export const LESSON_FORMS = ['урок', 'уроки', 'уроків'] as const
// After the preposition «з»: «з 1 уроку», «з 5 уроків».
export const LESSON_OF_FORMS = ['уроку', 'уроків', 'уроків'] as const
export const COURSE_FORMS = ['курс', 'курси', 'курсів'] as const
export const QUESTION_FORMS = ['питання', 'питання', 'питань'] as const
export const TEXT_LESSON_FORMS = ['текстовий', 'текстові', 'текстових'] as const

export function pluralUk(n: number, forms: PluralForms): string {
  const mod10 = n % 10
  const mod100 = n % 100
  if (mod10 === 1 && mod100 !== 11) return forms[0]
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return forms[1]
  return forms[2]
}

export function countUk(n: number, forms: PluralForms): string {
  return `${n} ${pluralUk(n, forms)}`
}

export function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => Array.from(word)[0].toLocaleUpperCase('uk'))
    .join('')
}

export function formatPercent(n: number): string {
  return `${n}\u00a0%`
}
