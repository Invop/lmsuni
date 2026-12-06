import type { Access, CollectionConfig } from 'payload'

import { denyField, isAdmin, isStaff, isSuperAdmin, relId, staffOnly } from '@/access'

/** Суперадмін змінює й видаляє будь-який файл, викладач лише власний; файл без власника належить суперадміну. */
const ownFiles: Access = ({ req }) => {
  if (isSuperAdmin(req.user)) return true
  if (!req.user || !isAdmin(req.user)) return false
  return { owner: { equals: req.user.id } }
}

/** Зображення для тексту уроків. */
export const Media: CollectionConfig = {
  slug: 'media',
  labels: { singular: 'Файл', plural: 'Медіа' },
  access: {
    read: () => true,
    create: staffOnly,
    update: ownFiles,
    delete: ownFiles,
  },
  fields: [
    {
      name: 'alt',
      label: 'Альтернативний текст',
      type: 'text',
      required: true,
    },
    {
      name: 'owner',
      label: 'Завантажив',
      type: 'relationship',
      relationTo: 'users',
      // Власник — той, хто завантажив файл; запит не задає й не змінює його.
      // Коли акаунт видалено, файл лишається без власника (ON DELETE SET NULL).
      defaultValue: ({ user }) => (user && isStaff(user) ? relId(user) : undefined),
      access: { create: denyField, update: denyField },
      admin: { readOnly: true, position: 'sidebar' },
    },
  ],
  upload: {
    mimeTypes: ['image/*'],
  },
}
