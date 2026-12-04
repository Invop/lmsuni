export type Highlighted = { pre: string; hit: string; post: string }

/** Splits `title` around the first case-insensitive (Cyrillic-aware) match of `query`. */
export function highlightMatch(title: string, query: string): Highlighted {
  const needle = query.trim().toLocaleLowerCase('uk')
  const index = needle ? title.toLocaleLowerCase('uk').indexOf(needle) : -1
  if (index < 0) return { pre: title, hit: '', post: '' }
  return {
    pre: title.slice(0, index),
    hit: title.slice(index, index + needle.length),
    post: title.slice(index + needle.length),
  }
}
