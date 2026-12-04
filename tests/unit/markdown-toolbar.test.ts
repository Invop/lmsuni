import { describe, expect, it } from 'vitest'

import { applyMarkdown } from '@/lib/markdown-toolbar'

describe('applyMarkdown', () => {
  it('bold wraps the selection', () => {
    expect(applyMarkdown('abc def', { start: 4, end: 7 }, 'bold')).toEqual({
      text: 'abc **def**',
      sel: { start: 6, end: 9 },
    })
  })

  it('bold with a caret inserts a pair and puts the caret between', () => {
    expect(applyMarkdown('abc', { start: 3, end: 3 }, 'bold')).toEqual({
      text: 'abc****',
      sel: { start: 5, end: 5 },
    })
  })

  it('italic wraps with underscores', () => {
    expect(applyMarkdown('abc def', { start: 4, end: 7 }, 'italic').text).toBe('abc _def_')
  })

  it('heading prefixes the caret line', () => {
    expect(applyMarkdown('a\nbc', { start: 3, end: 3 }, 'heading').text).toBe('a\n## bc')
  })

  it('heading with the caret at 0 on a leading empty line prefixes that line', () => {
    expect(applyMarkdown('\nabc', { start: 0, end: 0 }, 'heading').text).toBe('## \nabc')
  })

  it('list with the caret at 0 on a leading empty line prefixes that line', () => {
    expect(applyMarkdown('\nabc', { start: 0, end: 0 }, 'list').text).toBe('- \nabc')
  })

  it('list prefixes every selected line', () => {
    expect(applyMarkdown('one\ntwo', { start: 0, end: 7 }, 'list').text).toBe('- one\n- two')
  })

  it('link wraps the selection and selects the url', () => {
    expect(applyMarkdown('see docs', { start: 4, end: 8 }, 'link')).toEqual({
      text: 'see [docs](https://)',
      sel: { start: 11, end: 19 },
    })
  })

  it('link with a caret inserts a placeholder', () => {
    expect(applyMarkdown('', { start: 0, end: 0 }, 'link').text).toBe('[текст](https://)')
  })
})
