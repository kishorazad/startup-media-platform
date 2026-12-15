import type { GlobalConfig } from 'payload'

import { link } from '@/fields/link'
import { staffOnlyAccess } from '@/access/roles'
import { revalidateFooter } from './hooks/revalidateFooter'

export const Footer: GlobalConfig = {
  slug: 'footer',
  admin: {
    group: 'Website',
    description: 'Manage footer links displayed on the public website.',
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
          RowLabel: '@/Footer/RowLabel#RowLabel',
        },
      },
    },
  ],
  hooks: {
    afterChange: [revalidateFooter],
  },
}
