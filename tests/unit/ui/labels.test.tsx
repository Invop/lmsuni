import { render, screen } from '@testing-library/react'
import { toast } from 'sonner'
import { describe, expect, it } from 'vitest'

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Pagination,
  PaginationEllipsis,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet'
import { Toaster } from '@/components/ui/sonner'

// shadcn and sonner ship English defaults («Close», «Go to next page», «Notifications»).
describe('built-in UI texts are Ukrainian', () => {
  it('dialog: the close button and the footer button', () => {
    render(
      <Dialog open>
        <DialogContent>
          <DialogTitle>Діалог</DialogTitle>
          <DialogDescription>Опис</DialogDescription>
          <DialogFooter showCloseButton />
        </DialogContent>
      </Dialog>,
    )
    expect(screen.getAllByRole('button', { name: 'Закрити' })).toHaveLength(2)
  })

  it('sheet: the close button', () => {
    render(
      <Sheet open>
        <SheetContent>
          <SheetTitle>Панель</SheetTitle>
          <SheetDescription>Опис</SheetDescription>
        </SheetContent>
      </Sheet>,
    )
    expect(screen.getByRole('button', { name: 'Закрити' })).toBeInTheDocument()
  })

  it('pagination: landmark, previous, next and the ellipsis', () => {
    render(
      <Pagination>
        <PaginationPrevious href="?page=1" />
        <PaginationEllipsis />
        <PaginationNext href="?page=3" />
      </Pagination>,
    )
    expect(screen.getByRole('navigation', { name: 'Сторінки' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Попередня сторінка' })).toHaveTextContent('Попередня')
    expect(screen.getByRole('link', { name: 'Наступна сторінка' })).toHaveTextContent('Наступна')
    expect(screen.getByText('Інші сторінки')).toBeInTheDocument()
  })

  it('toasts: the notifications region', async () => {
    render(<Toaster />)
    toast('Ви записані на курс')
    expect(await screen.findByRole('region', { name: /^Сповіщення/ })).toBeInTheDocument()
  })
})
