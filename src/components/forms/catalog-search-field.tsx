'use client'

import { LoaderCircle, Search, X } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { searchQuerySchema } from '@/lib/validation/search'

const LABEL = 'Пошук за назвою курсу'

type CatalogSearchFieldProps = {
  /** The query currently applied (from the URL). */
  value: string
  onSearch: (query: string) => void
  pending?: boolean
  debounceMs?: number
  /** Input name and form action: make a plain GET submit work before hydration or without JS. */
  name?: string
  action?: string
}

export function CatalogSearchField({
  value,
  onSearch,
  pending = false,
  debounceMs = 300,
  name,
  action,
}: CatalogSearchFieldProps) {
  const id = useId()
  const errorId = `${id}-error`
  const inputRef = useRef<HTMLInputElement>(null)
  const [text, setText] = useState(value)
  const [error, setError] = useState<string | null>(null)

  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  // Queries this field emitted that have not come back as `value` yet.
  const pendingEmits = useRef<string[]>([])
  const latest = useRef({ value, onSearch })

  useEffect(() => {
    latest.current = { value, onSearch }
  })

  useEffect(() => {
    const emits = pendingEmits.current
    const index = emits.indexOf(value)
    if (index >= 0) {
      // Our own echo: drop it and every older one, keep what the user typed.
      emits.splice(0, index + 1)
      return
    }
    // Outside navigation (reset link, Back): follow the URL.
    emits.length = 0
    clearTimeout(timer.current)
    setText(value)
    setError(null)
  }, [value])

  useEffect(() => () => clearTimeout(timer.current), [])

  function emit(query: string) {
    const { value: applied, onSearch: search } = latest.current
    const last = pendingEmits.current.at(-1) ?? applied.trim()
    if (query === last) return
    pendingEmits.current.push(query)
    search(query)
  }

  function flush(raw: string) {
    clearTimeout(timer.current)
    const parsed = searchQuerySchema.safeParse(raw)
    if (parsed.success) emit(parsed.data)
  }

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const next = event.target.value
    setText(next)
    clearTimeout(timer.current)
    const parsed = searchQuerySchema.safeParse(next)
    if (!parsed.success) {
      setError(parsed.error.issues[0].message)
      return
    }
    setError(null)
    timer.current = setTimeout(() => emit(parsed.data), debounceMs)
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    flush(text)
  }

  function handleClear() {
    clearTimeout(timer.current)
    setText('')
    setError(null)
    // Always searches, so a cleared field stays cleared even if the URL has no query.
    pendingEmits.current.push('')
    latest.current.onSearch('')
    inputRef.current?.focus()
  }

  return (
    <form
      role="search"
      action={action}
      onSubmit={handleSubmit}
      className="flex w-[360px] max-w-full flex-col gap-2"
    >
      <label htmlFor={id} className="sr-only">
        {LABEL}
      </label>
      <div className="relative">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          ref={inputRef}
          id={id}
          name={name}
          type="search"
          value={text}
          onChange={handleChange}
          placeholder={LABEL}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className="h-10 pr-10 pl-9 [&::-webkit-search-cancel-button]:appearance-none"
        />
        {pending ? (
          <span
            role="status"
            aria-label="Шукаємо…"
            className="absolute top-1/2 right-3 -translate-y-1/2"
          >
            <LoaderCircle aria-hidden="true" className="size-4 animate-spin text-primary" />
          </span>
        ) : text ? (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Очистити пошук"
            onClick={handleClear}
            className="absolute top-1/2 right-1 -translate-y-1/2 text-muted-foreground"
          >
            <X />
          </Button>
        ) : null}
      </div>
      {error ? (
        <p id={errorId} className="text-[13px] font-medium text-destructive">
          {error}
        </p>
      ) : null}
    </form>
  )
}
