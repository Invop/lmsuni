import type { Metadata } from 'next'
import React from 'react'

import { Toaster } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'

import { inter } from './font'
import './globals.css'

export const metadata: Metadata = {
  title: {
    default: 'LMS',
    template: '%s · LMS',
  },
  description: 'Навчальна платформа',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="uk" className={inter.variable}>
      <body className="min-h-dvh">
        <TooltipProvider>{children}</TooltipProvider>
        <Toaster />
      </body>
    </html>
  )
}
