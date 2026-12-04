export type MarkdownAction = 'heading' | 'bold' | 'italic' | 'list' | 'link'

type Selection = { start: number; end: number }
type Result = { text: string; sel: Selection }

const wrap = (text: string, { start, end }: Selection, mark: string): Result => ({
  text: text.slice(0, start) + mark + text.slice(start, end) + mark + text.slice(end),
  sel: { start: start + mark.length, end: end + mark.length },
})

/** Prefixes every line that intersects the selection. */
const prefixLines = (text: string, { start, end }: Selection, prefix: string): Result => {
  const lineStart = start === 0 ? 0 : text.lastIndexOf('\n', start - 1) + 1
  // A selection ending right after a line break does not touch the next line.
  const last = end > start && text[end - 1] === '\n' ? end - 1 : end
  const nextBreak = text.indexOf('\n', last)
  const lineEnd = nextBreak === -1 ? text.length : nextBreak
  const lines = text.slice(lineStart, lineEnd).split('\n')
  return {
    text: text.slice(0, lineStart) + lines.map((l) => prefix + l).join('\n') + text.slice(lineEnd),
    sel: {
      start: start + prefix.length,
      end: end + prefix.length * lines.length,
    },
  }
}

/** Pure Markdown formatting for a textarea: returns the new text and selection. */
export function applyMarkdown(text: string, sel: Selection, action: MarkdownAction): Result {
  switch (action) {
    case 'bold':
      return wrap(text, sel, '**')
    case 'italic':
      return wrap(text, sel, '_')
    case 'heading': {
      const lineStart = sel.start === 0 ? 0 : text.lastIndexOf('\n', sel.start - 1) + 1
      return {
        text: text.slice(0, lineStart) + '## ' + text.slice(lineStart),
        sel: { start: sel.start + 3, end: sel.end + 3 },
      }
    }
    case 'list':
      return prefixLines(text, sel, '- ')
    case 'link': {
      const label = sel.start === sel.end ? 'текст' : text.slice(sel.start, sel.end)
      const url = 'https://'
      const urlStart = sel.start + 1 + label.length + 2
      return {
        text: `${text.slice(0, sel.start)}[${label}](${url})${text.slice(sel.end)}`,
        sel: { start: urlStart, end: urlStart + url.length },
      }
    }
  }
}
