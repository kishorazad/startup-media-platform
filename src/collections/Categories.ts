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
    group: 'Editorial',
    description: 'Organise the newsroom into topics such as Startups, Funding, Technology and Business.',
    useAsTitle: 'title',
    defaultColumns: ['title', 'slug', 'updatedAt'],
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
