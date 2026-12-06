import { Inter } from 'next/font/google'

/** Шрифт сайту: кореневий layout і глобальна 404 (вона рендериться без layout-а). */
export const inter = Inter({
  subsets: ['latin', 'cyrillic'],
  variable: '--font-inter',
})
