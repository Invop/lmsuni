import { NotFoundMain } from '@/components/not-found-main'
import { SiteShell } from '@/components/site-shell'

/** `notFound()` на сторінках сайту поза курсами (наприклад, /dev/forms): та сама 404 з хедером. */
export default function FrontendNotFound() {
  return (
    <SiteShell>
      <NotFoundMain />
    </SiteShell>
  )
}
