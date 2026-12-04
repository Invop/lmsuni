import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { CatalogSearchField } from '@/components/forms/catalog-search-field'

const LABEL = 'Пошук за назвою курсу'
const TOO_LONG = 'Запит задовгий — до 100 символів'

describe('CatalogSearchField', () => {
  const onSearch = vi.fn()
  let user: ReturnType<typeof userEvent.setup>

  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    onSearch.mockClear()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  const input = () => screen.getByLabelText(LABEL)

  it('ховає рідну кнопку очищення WebKit', () => {
    render(<CatalogSearchField value="" onSearch={onSearch} />)
    expect(input().className).toContain('[&::-webkit-search-cancel-button]:appearance-none')
  })

  it('name та action передаються в input і form', () => {
    render(<CatalogSearchField value="" onSearch={onSearch} name="q" action="/courses" />)
    expect(input()).toHaveAttribute('name', 'q')
    expect(screen.getByRole('search')).toHaveAttribute('action', '/courses')
  })

  it('шукає через 300 мс і обрізає пробіли', async () => {
    render(<CatalogSearchField value="" onSearch={onSearch} />)
    await user.type(input(), '  python ')
    act(() => vi.advanceTimersByTime(250))
    expect(onSearch).not.toHaveBeenCalled()
    act(() => vi.advanceTimersByTime(50))
    expect(onSearch).toHaveBeenCalledExactlyOnceWith('python')
  })

  it('не шукає вже застосований запит', async () => {
    render(<CatalogSearchField value="python" onSearch={onSearch} />)
    await user.type(input(), ' ')
    act(() => vi.advanceTimersByTime(500))
    expect(onSearch).not.toHaveBeenCalled()
  })

  it('Enter шукає одразу', async () => {
    render(<CatalogSearchField value="" onSearch={onSearch} />)
    await user.type(input(), 'sql{Enter}')
    expect(onSearch).toHaveBeenCalledExactlyOnceWith('sql')
    act(() => vi.advanceTimersByTime(500))
    expect(onSearch).toHaveBeenCalledTimes(1)
  })

  it('понад 100 символів: помилка, aria-invalid, без пошуку', async () => {
    render(<CatalogSearchField value="" onSearch={onSearch} />)
    await user.click(input())
    await user.paste('x'.repeat(101))
    const error = screen.getByText(TOO_LONG)
    expect(input()).toHaveAttribute('aria-invalid', 'true')
    expect(input()).toHaveAttribute('aria-describedby', error.id)
    act(() => vi.advanceTimersByTime(500))
    expect(onSearch).not.toHaveBeenCalled()
  })

  it('помилка скасовує відкладений пошук і зникає, коли текст валідний', async () => {
    render(<CatalogSearchField value="" onSearch={onSearch} />)
    await user.type(input(), 'abc')
    await user.paste('x'.repeat(101))
    act(() => vi.advanceTimersByTime(500))
    expect(onSearch).not.toHaveBeenCalled()
    await user.clear(input())
    await user.type(input(), 'ok')
    expect(screen.queryByText(TOO_LONG)).not.toBeInTheDocument()
    expect(input()).not.toHaveAttribute('aria-invalid', 'true')
    act(() => vi.advanceTimersByTime(300))
    expect(onSearch).toHaveBeenCalledExactlyOnceWith('ok')
  })

  it('кнопка очищення шукає "" одразу і лишає фокус', async () => {
    render(<CatalogSearchField value="python" onSearch={onSearch} />)
    await user.click(screen.getByRole('button', { name: 'Очистити пошук' }))
    expect(onSearch).toHaveBeenCalledExactlyOnceWith('')
    expect(input()).toHaveValue('')
    expect(input()).toHaveFocus()
    expect(screen.queryByRole('button', { name: 'Очистити пошук' })).not.toBeInTheDocument()
  })

  it('зовнішнє скидання очищає поле', () => {
    const { rerender } = render(<CatalogSearchField value="квантова фізика" onSearch={onSearch} />)
    rerender(<CatalogSearchField value="" onSearch={onSearch} />)
    expect(input()).toHaveValue('')
  })

  it('застосування власного запиту лишає набраний текст і фокус', async () => {
    const { rerender } = render(<CatalogSearchField value="" onSearch={onSearch} />)
    await user.type(input(), 'pyth')
    act(() => vi.advanceTimersByTime(300))
    expect(onSearch).toHaveBeenCalledWith('pyth')
    await user.type(input(), 'o')
    rerender(<CatalogSearchField value="pyth" onSearch={onSearch} />)
    expect(input()).toHaveValue('pytho')
    expect(input()).toHaveFocus()
  })

  it('пізня відповідь на старіший запит не стирає набране', async () => {
    const { rerender } = render(<CatalogSearchField value="" onSearch={onSearch} />)
    await user.type(input(), 'a')
    act(() => vi.advanceTimersByTime(300))
    expect(onSearch).toHaveBeenLastCalledWith('a')
    await user.type(input(), 'b')
    act(() => vi.advanceTimersByTime(300))
    expect(onSearch).toHaveBeenLastCalledWith('ab')
    rerender(<CatalogSearchField value="a" onSearch={onSearch} />)
    expect(input()).toHaveValue('ab')
    rerender(<CatalogSearchField value="ab" onSearch={onSearch} />)
    expect(input()).toHaveValue('ab')
    rerender(<CatalogSearchField value="" onSearch={onSearch} />)
    expect(input()).toHaveValue('')
  })

  it('під час пошуку показує спінер замість кнопки очищення', () => {
    render(<CatalogSearchField value="python" onSearch={onSearch} pending />)
    expect(screen.getByRole('status', { name: 'Шукаємо…' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Очистити пошук' })).not.toBeInTheDocument()
  })
})
