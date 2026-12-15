import type { GlobalConfig } from 'payload'

import { link } from '@/fields/link'
import { staffOnlyAccess } from '@/access/roles'
import { revalidateHeader } from './hooks/revalidateHeader'

export const Header: GlobalConfig = {
  slug: 'header',
  admin: {
    group: 'Website',
    description: 'Manage the public website navigation and topic links.',
  },
  access: {
    read: () => true,
    update: staffOnlyAccess,
  },
  fields: [
    {
      name: 'navItems',
      type: 'array',
      fields: [
        link({
          appearances: false,
        }),
      ],
      maxRows: 6,
      admin: {
        initCollapsed: true,
        components: {
          RowLabel: '@/Header/RowLabel#RowLabel',
        },
      },
    },
  ],
  hooks: {
    afterChange: [revalidateHeader],
  },
}
