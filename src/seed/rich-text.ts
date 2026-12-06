/**
 * Lexical-документи для seed-а: заголовки, абзаци, маркований список і код.
 * Рядок — це абзац. Код — абзац із рядків моноширинного тексту (формат `code`),
 * розділених переносами: вбудованого блоку коду в редакторі за замовчуванням немає.
 */
export type Block = string | { h2: string } | { p: string } | { ul: string[] } | { code: string[] }

const CODE_FORMAT = 16

const textNode = (text: string, format = 0) => ({
  type: 'text',
  text,
  format,
  detail: 0,
  mode: 'normal',
  style: '',
  version: 1,
})

const element = { format: '', indent: 0, version: 1, direction: 'ltr' }

const blockNode = (block: Block) => {
  if (typeof block === 'string') return blockNode({ p: block })
  if ('h2' in block) {
    return { type: 'heading', tag: 'h2', ...element, children: [textNode(block.h2)] }
  }
  if ('ul' in block) {
    return {
      type: 'list',
      listType: 'bullet',
      start: 1,
      tag: 'ul',
      ...element,
      children: block.ul.map((item, index) => ({
        type: 'listitem',
        value: index + 1,
        ...element,
        children: [textNode(item)],
      })),
    }
  }
  if ('code' in block) {
    return {
      type: 'paragraph',
      textFormat: CODE_FORMAT,
      textStyle: '',
      ...element,
      children: block.code.flatMap((line, index) => [
        ...(index > 0 ? [{ type: 'linebreak', version: 1 }] : []),
        textNode(line, CODE_FORMAT),
      ]),
    }
  }
  return {
    type: 'paragraph',
    textFormat: 0,
    textStyle: '',
    ...element,
    children: [textNode(block.p)],
  }
}

export const richText = (blocks: Block[]) => ({
  root: {
    type: 'root',
    format: '' as const,
    indent: 0,
    version: 1,
    direction: 'ltr' as const,
    children: blocks.map(blockNode),
  },
})
