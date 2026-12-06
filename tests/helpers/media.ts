import type { Payload } from 'payload'

import type { Media, User } from '@/payload-types'

const PIXEL = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
)

/**
 * Завантажує піксель 1×1 від імені користувача (`overrideAccess: false`).
 * З `null` доступ обходиться: так виходить файл без власника, як до цієї фази.
 */
export async function uploadImage(
  payload: Payload,
  user: User | null,
  alt: string,
  data: { owner?: number } = {},
): Promise<Media> {
  return payload.create({
    collection: 'media',
    data: { alt, ...data },
    file: { data: PIXEL, mimetype: 'image/png', name: 'pixel.png', size: PIXEL.length },
    ...(user ? { overrideAccess: false as const, user } : { overrideAccess: true as const }),
  })
}
