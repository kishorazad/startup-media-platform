import type { CollectionConfig } from 'payload'

import { authenticated } from '../../access/authenticated'
import {
  isAdminUser,
  isStaffUser,
  usersCreateAccess,
  usersReadAccess,
  usersUpdateAccess,
} from '../../access/roles'

export const Users: CollectionConfig = {
  slug: 'users',
  access: {
    admin: authenticated,
    create: usersCreateAccess,
    delete: ({ req }) => isAdminUser(req.user),
    read: usersReadAccess,
    update: usersUpdateAccess,
  },
  admin: {
    group: 'Team',
    description: 'Manage administrator, editor, author and co-author accounts.',
    hidden: ({ user }) => !user || !['admin', 'editor'].includes((user as { role?: string }).role || ''),
    defaultColumns: ['name', 'email', 'role', 'updatedAt'],
    useAsTitle: 'name',
  },
  auth: true,
  fields: [
    {
      name: 'name',
      type: 'text',
    },
    {
      name: 'role',
      type: 'select',
      required: true,
      defaultValue: 'author',
      options: [
        { label: 'Administrator', value: 'admin' },
        { label: 'Editor', value: 'editor' },
        { label: 'Author', value: 'author' },
        { label: 'Co-Author', value: 'co-author' },
      ],
      admin: {
        position: 'sidebar',
        description: 'Only administrators can assign or change editorial roles.',
      },
      access: {
        read: ({ req }) => isStaffUser(req.user),
        update: ({ req }) => isAdminUser(req.user),
      },
    },
  ],
  hooks: {
    beforeChange: [
      async ({ data, operation, req }) => {
        const nextData = { ...data } as typeof data & { role?: string }

        if (operation === 'create') {
          const existingUsers = await req.payload.find({
            collection: 'users',
            depth: 0,
            limit: 1,
            overrideAccess: true,
          })

          if (existingUsers.totalDocs === 0) {
            // The first account becomes the initial administrator.
            nextData.role = 'admin'
          } else if (!isAdminUser(req.user)) {
            nextData.role = 'author'
          }
        } else if (!isAdminUser(req.user)) {
          // Never allow a non-admin update to change its own role.
          delete nextData.role
        }

        return nextData
      },
    ],
  },
  timestamps: true,
}
