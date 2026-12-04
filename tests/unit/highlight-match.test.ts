import { describe, expect, it } from 'vitest'

import { highlightMatch } from '@/app/(frontend)/dev/forms/_lib/highlight'

describe('highlightMatch', () => {
  it('знаходить кирилицю без урахування регістру й зберігає регістр заголовка', () => {
    expect(highlightMatch('Основи UX-дизайну', 'ОСНОВИ')).toEqual({
      pre: '',
      hit: 'Основи',
      post: ' UX-дизайну',
    })
  })

  it('виділяє збіг усередині назви', () => {
    expect(highlightMatch('Аналіз даних з Python і pandas', 'python')).toEqual({
      pre: 'Аналіз даних з ',
      hit: 'Python',
      post: ' і pandas',
    })
  })

  it('обрізає пробіли навколо запиту', () => {
    expect(highlightMatch('Python для початківців', '  pyth ').hit).toBe('Pyth')
  })

  it('без збігу або з порожнім запитом повертає назву цілою', () => {
    const whole = { pre: 'Фінансова грамотність', hit: '', post: '' }
    expect(highlightMatch('Фінансова грамотність', 'блокчейн')).toEqual(whole)
    expect(highlightMatch('Фінансова грамотність', '')).toEqual(whole)
  })

  it('апостроф у запиті збігається з будь-яким апострофом у назві', () => {
    expect(highlightMatch('Об’єктно-орієнтоване програмування', "об'єкт")).toEqual({
      pre: '',
      hit: 'Об’єкт',
      post: 'но-орієнтоване програмування',
    })
  })
})
