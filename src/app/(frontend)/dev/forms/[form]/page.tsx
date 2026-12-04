import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { ShowcasePage } from '../_components/showcase-page'
import { FORMS } from '../_lib/registry'

export const dynamicParams = false

export function generateStaticParams() {
  return FORMS.map((entry) => ({ form: entry.slug }))
}

export async function generateMetadata(props: {
  params: Promise<{ form: string }>
}): Promise<Metadata> {
  const { form } = await props.params
  const entry = FORMS.find((f) => f.slug === form)
  return { title: entry?.title, robots: { index: false } }
}

export default async function FormPage(props: { params: Promise<{ form: string }> }) {
  const { form } = await props.params
  const entry = FORMS.find((f) => f.slug === form)
  if (!entry) notFound()
  return <ShowcasePage entry={entry} />
}
