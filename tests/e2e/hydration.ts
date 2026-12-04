import type { Page } from '@playwright/test'

// Test-only: resolves once React has hydrated every <form> on the page (or <main>, with no form).
// React stores `__reactProps$…` on a DOM node when it hydrates it, so the key's presence on a
// <form> means its onSubmit is attached and a click will not fall back to a native submit.
// Checking all forms (not just the first) covers pages that hydrate in several Suspense chunks.
export async function waitForHydration(page: Page) {
  await page.waitForFunction(() => {
    const hydrated = (el: Element) => Object.keys(el).some((k) => k.startsWith('__reactProps$'))
    const forms = [...document.querySelectorAll('form')]
    if (forms.length > 0) return forms.every(hydrated)
    const main = document.querySelector('main')
    return !!main && hydrated(main)
  })
}
