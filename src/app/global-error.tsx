'use client'

import { routes } from '@/lib/routes'

// Замінює кореневий layout, коли той сам упав (і сайту, і адмінки). Стилі вбудовані:
// глобальний CSS сайту тут не підключаємо, щоб він не потрапив в адмінку Payload.
const styles = {
  body: {
    margin: 0,
    minHeight: '100dvh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    background: '#ffffff',
    color: '#09090b',
    fontFamily: 'Inter, system-ui, -apple-system, "Segoe UI", sans-serif',
  },
  main: { maxWidth: 440, textAlign: 'center' as const },
  title: { margin: '0 0 8px', fontSize: 18, fontWeight: 600 },
  text: { margin: '0 0 20px', fontSize: 14, lineHeight: '20px', color: '#71717a' },
  actions: { display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' as const },
  button: {
    height: 36,
    padding: '0 12px',
    border: 0,
    borderRadius: 8,
    background: '#4f46e5',
    color: '#ffffff',
    font: 'inherit',
    fontSize: 14,
    fontWeight: 500,
    cursor: 'pointer',
  },
  link: {
    display: 'inline-flex',
    alignItems: 'center',
    height: 34,
    padding: '0 12px',
    border: '1px solid #e4e4e7',
    borderRadius: 8,
    color: '#09090b',
    fontSize: 14,
    fontWeight: 500,
    textDecoration: 'none',
  },
}

export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="uk">
      <body style={styles.body}>
        <title>Помилка · LMS</title>
        <main role="alert" style={styles.main}>
          <h1 style={styles.title}>Не вдалося завантажити сторінку</h1>
          <p style={styles.text}>
            Сталася помилка на сервері. Спробуйте ще раз або поверніться до каталогу.
          </p>
          <div style={styles.actions}>
            <button type="button" style={styles.button} onClick={() => retry()}>
              Спробувати ще раз
            </button>
            {/* Звичайне посилання: після падіння кореневого layout-а потрібне повне перезавантаження. */}
            <a href={routes.catalog} style={styles.link}>
              До каталогу
            </a>
          </div>
        </main>
      </body>
    </html>
  )
}
