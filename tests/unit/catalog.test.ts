import { describe, expect, it } from 'vitest'

import { catalogHref, filterByTitle, normalizeQuery, paginate, parsePage } from '@/lib/catalog'

const courses = [
  { title: 'Основи JavaScript' },
  { title: 'Вступ до UX-дизайну' },
  { title: 'Основи Python для початківців' },
]

describe('filterByTitle', () => {
  it('шукає кирилицю без урахування регістру', () => {
    expect(filterByTitle(courses, 'ОСНОВИ').map((c) => c.title)).toEqual([
      'Основи JavaScript',
      'Основи Python для початківців',
    ])
  })

  it('шукає латиницю без урахування регістру', () => {
    expect(filterByTitle(courses, 'python')).toHaveLength(1)
  })

  it('порожній запит повертає все', () => {
    expect(filterByTitle(courses, '')).toHaveLength(3)
  })

  it('без збігів повертає порожній масив', () => {
    expect(filterByTitle(courses, 'квантова фізика')).toEqual([])
  })

  it('будь-який апостроф у запиті знаходить будь-який апостроф у назві', () => {
    const titles = [
      { title: 'Об’єктно-орієнтоване програмування' },
      { title: 'Інтервʼю з користувачами' },
      { title: "Об'єкти в JavaScript" },
    ]
    expect(filterByTitle(titles, "об'єкт").map((c) => c.title)).toEqual([
      'Об’єктно-орієнтоване програмування',
      "Об'єкти в JavaScript",
    ])
    expect(filterByTitle(titles, "інтерв'ю").map((c) => c.title)).toEqual([
      'Інтервʼю з користувачами',
    ])
    expect(filterByTitle(titles, 'ОБ’ЄКТ')).toHaveLength(2)
  })
})

describe('normalizeQuery', () => {
  it('бере перший елемент масиву й обрізає пробіли', () => {
    expect(normalizeQuery(['  Python ', 'x'])).toBe('Python')
  })

  it('undefined дає порожній рядок', () => {
    expect(normalizeQuery(undefined)).toBe('')
  })
})

describe('parsePage', () => {
  it('некоректні значення дають 1', () => {
    for (const raw of [undefined, '0', '-3', 'abc', '2.5', '']) expect(parsePage(raw)).toBe(1)
  })

  it('додатне ціле повертається як є', () => {
    expect(parsePage('3')).toBe(3)
  })

  it('з масиву береться перший елемент', () => {
    expect(parsePage(['2', '5'])).toBe(2)
  })
})

describe('paginate', () => {
  const items = Array.from({ length: 25 }, (_, i) => i + 1)

  it('повертає потрібну сторінку', () => {
    expect(paginate(items, 2)).toEqual({
      items: items.slice(12, 24),
      page: 2,
      totalPages: 3,
      total: 25,
    })
  })

  it('сторінка поза межами обмежується останньою', () => {
    expect(paginate(items, 99)).toMatchObject({ items: [25], page: 3 })
  })

  it('порожній список — одна порожня сторінка', () => {
    expect(paginate([], 5)).toEqual({ items: [], page: 1, totalPages: 1, total: 0 })
  })
})

describe('catalogHref', () => {
  it('без параметрів — /courses', () => {
    expect(catalogHref({})).toBe('/courses')
  })

  it('пропускає порожній запит і першу сторінку', () => {
    expect(catalogHref({ q: '  ', page: 1 })).toBe('/courses')
  })

  it('додає q і page', () => {
    expect(catalogHref({ q: 'python', page: 2 })).toBe('/courses?q=python&page=2')
  })

  it('кодує кирилицю так, що вона читається назад', () => {
    expect(new URL(catalogHref({ q: 'квантова фізика' }), 'http://x').searchParams.get('q')).toBe(
      'квантова фізика',
    )
  })
})
