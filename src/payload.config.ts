import { sqliteAdapter } from '@payloadcms/db-sqlite'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { uk } from '@payloadcms/translations/languages/uk'
import { buildConfig } from 'payload'
import sharp from 'sharp'
import { fileURLToPath } from 'url'

import { Courses } from './collections/Courses'
import { Enrollments } from './collections/Enrollments'
import { translateErrors } from './collections/hooks/translate-errors'
import { Lessons } from './collections/Lessons'
import { Media } from './collections/Media'
import { TestAttempts } from './collections/TestAttempts'
import { Tests } from './collections/Tests'
import { Users } from './collections/Users'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  serverURL: process.env.NEXT_PUBLIC_SERVER_URL || '',
  admin: {
    user: Users.slug,
    // Вбудована іконка замість Gravatar: без запиту до gravatar.com і без англійського alt «yas».
    avatar: 'default',
    dateFormat: 'dd.MM.yyyy HH:mm',
    importMap: {
      baseDir: path.resolve(dirname),
    },
    meta: {
      titleSuffix: ' · LMS',
    },
  },
  i18n: { supportedLanguages: { uk }, fallbackLanguage: 'uk' },
  collections: [Users, Courses, Lessons, Tests, Enrollments, TestAttempts, Media],
  // Повідомлення про помилки, які бачить користувач, — українською (див. хук).
  hooks: { afterError: [translateErrors] },
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: sqliteAdapter({
    client: {
      url: process.env.DATABASE_URL || '',
    },
  }),
  sharp,
  plugins: [],
})
