/** The only fake network of the showcase: resolves with `result` after `ms`. */
export function simulate<T>(result: T, ms = 1200): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(result), ms))
}
