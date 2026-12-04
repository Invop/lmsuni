import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tsconfigPaths from 'vite-tsconfig-paths'

const shared = {
  plugins: [tsconfigPaths(), react()],
  test: {
    environment: 'jsdom' as const,
    setupFiles: ['./vitest.setup.ts'],
  },
}

export default defineConfig({
  test: {
    projects: [
      {
        ...shared,
        test: {
          ...shared.test,
          name: 'unit',
          include: ['tests/unit/**/*.test.{ts,tsx}'],
        },
      },
      {
        ...shared,
        test: {
          ...shared.test,
          name: 'int',
          include: ['tests/int/**/*.int.spec.ts'],
          // Int-тести ділять один lms.db: паралельні getPayload() дають SQLITE_BUSY.
          fileParallelism: false,
        },
      },
    ],
  },
})
