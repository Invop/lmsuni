import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { cache } from 'react'

import { LearnShell } from '@/components/learn/learn-shell'
import { OwnerPreviewNote } from '@/components/learn/owner-preview-note'
import { TestIntro } from '@/components/learn/test-intro'
import { TestPageForm } from '@/components/learn/test-page-form'
import { TestPreview } from '@/components/learn/test-preview'
import { NOT_FOUND_TITLE } from '@/components/not-found-main'
import { getTestView } from '@/lib/data/learn-views'
import { getPayloadClient } from '@/lib/data/payload'
import { getCurrentUser } from '@/lib/data/session'
import { routes } from '@/lib/routes'

const loadTest = cache(async (courseId: string) => {
  const [payload, user] = await Promise.all([getPayloadClient(), getCurrentUser()])
  return getTestView(payload, user, courseId)
})

export async function generateMetadata(props: PageProps<'/courses/[id]/test'>): Promise<Metadata> {
  const access = await loadTest((await props.params).id)
  return { title: access.kind === 'not-found' ? NOT_FOUND_TITLE : 'Підсумковий тест' }
}

export default async function TestPage(props: PageProps<'/courses/[id]/test'>) {
  const { id } = await props.params
  const access = await loadTest(id)
  if (access.kind === 'not-found') notFound()
  if (access.kind === 'locked') {
    redirect(access.viewer === 'teacher' ? routes.course(id) : routes.courseLocked(id, 'test'))
  }
  const view = access.view

  return (
    <LearnShell ctx={view} current="test">
      <TestIntro
        questionCount={view.questions.length}
        passingScore={view.passingScore}
        bestScore={view.bestTestScore}
        hideBest={view.preview}
      />
      {view.preview ? (
        <>
          <OwnerPreviewNote
            courseId={view.course.id}
            text={
              view.asSuperAdmin
                ? 'Це перегляд тесту. Суперадмін не проходить тести.'
                : 'Це перегляд тесту. Викладач не проходить власний тест.'
            }
          />
          <TestPreview questions={view.questions} />
        </>
      ) : (
        <TestPageForm
          courseId={view.course.id}
          questions={view.questions}
          passingScore={view.passingScore}
          bestScore={view.bestTestScore}
        />
      )}
    </LearnShell>
  )
}
