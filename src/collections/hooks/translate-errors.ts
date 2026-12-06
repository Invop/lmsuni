import { getTranslation } from '@payloadcms/translations'
import { en } from '@payloadcms/translations/languages/en'
import { LockedAuth, type AfterErrorHook, type PayloadRequest } from 'payload'

type ErrorItem = NonNullable<Parameters<AfterErrorHook>[0]['result']>['errors'][number]
type FieldError = { label?: unknown; message?: string; path?: string }

/** Підсумок ValidationError, який Payload пише англійською, коли його створили без `t`. */
const ENGLISH_SUMMARIES = [
  en.translations.error.followingFieldsInvalid_one,
  en.translations.error.followingFieldsInvalid_other,
]

/** Замасковані внутрішні помилки REST (`routeError`, `formatErrors`). */
const ENGLISH_UNKNOWN = new Set(['Something went wrong.', en.translations.error.unknown])

/**
 * SQLite називає порушений унікальний індекс зв'язку колонкою (`course_id`), а не полем (`course`):
 * адмінка не знаходить такого поля й показує назву колонки в тості.
 */
const fieldPath = (error: FieldError, names: Set<string | undefined>): FieldError => {
  const column = error.path?.match(/^(.+)_id$/)?.[1]
  return column && !names.has(error.path) && names.has(column) ? { ...error, path: column } : error
}

/** Назва поля для підсумку: власна мітка помилки, мітка поля колекції або шлях. */
const fieldLabel = (
  error: FieldError,
  fields: readonly { name?: string; label?: unknown }[],
  req: PayloadRequest,
): string => {
  // Мітки полів тут — рядки, обʼєкти перекладів або функції від `t`, не JSX.
  const translate = (label: unknown) =>
    String(getTranslation(label as Parameters<typeof getTranslation>[0], req.i18n))
  if (error.label) return translate(error.label)
  const name = error.path?.split('.')[0]
  const field = fields.find((f) => f.name === name)
  return field?.label ? translate(field.label) : (error.path ?? '')
}

/**
 * Відповіді REST, які бачить користувач (адмінка показує `message` у тості, сайт читає помилки входу),
 * українською. Payload пише англійською підсумок ValidationError, створеної без `t` (наші хуки
 * колекцій, перевірка зайнятого email під час реєстрації) і текст прихованих внутрішніх помилок;
 * колонку SQLite в помилці унікальності замінюємо полем. Заблокованому входу додаємо `name`, щоб сайт відрізнив його від невірного пароля.
 */
export const translateErrors: AfterErrorHook = ({ collection, error, req, result }) => {
  if (!result?.errors?.length) return
  const fields = (collection?.fields ?? []) as { name?: string; label?: unknown }[]
  const names = new Set(fields.map((f) => f.name))

  let changed = false
  const errors = result.errors.map((item): ErrorItem => {
    const message = item.message ?? ''
    if (error instanceof LockedAuth) {
      changed = true
      return { ...item, name: error.name }
    }
    if (ENGLISH_UNKNOWN.has(message)) {
      changed = true
      return { ...item, message: req.t('error:unknown') }
    }
    const data = item.data as { errors?: FieldError[] } | undefined
    if (!data?.errors?.length) return item
    const fieldErrors = data.errors.map((e) => fieldPath(e, names))
    const renamed = fieldErrors.some((e, i) => e !== data.errors![i])
    if (renamed || ENGLISH_SUMMARIES.some((s) => message.startsWith(s))) {
      changed = true
      const summary = req.t('error:followingFieldsInvalid', { count: fieldErrors.length })
      const labels = fieldErrors.map((e) => fieldLabel(e, fields, req)).join(', ')
      return { ...item, data: { ...data, errors: fieldErrors }, message: `${summary} ${labels}` }
    }
    return item
  })
  return changed ? { response: { ...result, errors } } : undefined
}
