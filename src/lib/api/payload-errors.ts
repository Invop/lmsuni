export type FieldError = { path: string; message: string }

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

/** Collects every `{ path, message }` from a Payload validation error body. Never throws. */
export function readFieldErrors(body: unknown): FieldError[] {
  if (!isRecord(body) || !Array.isArray(body.errors)) return []

  const result: FieldError[] = []
  for (const error of body.errors) {
    if (!isRecord(error) || !isRecord(error.data) || !Array.isArray(error.data.errors)) continue
    for (const item of error.data.errors) {
      if (isRecord(item) && typeof item.path === 'string' && typeof item.message === 'string') {
        result.push({ path: item.path, message: item.message })
      }
    }
  }
  return result
}

/** True when Payload refused a login because the account is locked (see `translateErrors`). */
export function isLockedLogin(body: unknown): boolean {
  if (!isRecord(body) || !Array.isArray(body.errors)) return false
  return body.errors.some((error) => isRecord(error) && error.name === 'LockedAuth')
}

/** Parses a response body as JSON; an unreadable body counts as `{}`. */
export async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json()
  } catch {
    return {}
  }
}
