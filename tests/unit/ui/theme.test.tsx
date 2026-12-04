import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { Alert, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'

describe('theme tokens from the design', () => {
  it('«Опубліковано» / «Складено» badge is #166534 on #DCFCE7', () => {
    render(<Badge variant="success">Опубліковано</Badge>)
    expect(screen.getByText('Опубліковано')).toHaveClass('bg-success-soft', 'text-success-soft-foreground', 'rounded-md')
  })
  it('«Не складено» badge is solid red', () => {
    render(<Badge variant="destructive">Не складено</Badge>)
    expect(screen.getByText('Не складено')).toHaveClass('bg-destructive', 'text-white')
  })
  it('destructive alert is red-50 with a red-200 border', () => {
    render(<Alert variant="destructive"><AlertTitle>x</AlertTitle></Alert>)
    expect(screen.getByRole('alert')).toHaveClass('bg-red-50', 'border-red-200', 'text-red-700')
  })
})
