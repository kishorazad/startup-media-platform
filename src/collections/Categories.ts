import type { CollectionConfig } from 'payload'

import { anyone } from '../access/anyone'
import { staffOnlyAccess } from '../access/roles'
import { slugField } from 'payload'

export const Categories: CollectionConfig = {
  slug: 'categories',
  access: {
    create: staffOnlyAccess,
    delete: staffOnlyAccess,
    read: anyone,
    update: staffOnlyAccess,
  },
  admin: {
    useAsTitle: 'title',
  },
  fields: [
    {
      name: 'title',
      type: 'text',
      required: true,
    },
    slugField({
      position: undefined,
    }),
  ],
}
