import type { CollectionConfig } from 'payload'
import { isAdminUser, isStaffUser, staffOnlyAccess } from '@/access/roles'

export const NewsInbox: CollectionConfig<'news-inbox'> = {
  slug: 'news-inbox',
  access: {
    create: staffOnlyAccess,
    delete: ({ req }) => isAdminUser(req.user),
    read: ({ req }) => isStaffUser(req.user),
    update: staffOnlyAccess,
  },
  admin: {
    group: 'Newsroom',
    description: 'Incoming story leads. Review, verify and write original coverage before publication.',
    useAsTitle: 'originalTitle',
    defaultColumns: ['originalTitle', 'sourceName', 'publishedAt', 'language', 'status'],
    hidden: ({ user }) => !user || !['admin', 'editor'].includes((user as { role?: string }).role || ''),
  },
  fields: [
    { name: 'originalTitle', type: 'text', required: true },
    { name: 'excerpt', type: 'textarea', admin: { description: 'Short provider description only, not a full article.' } },
    { name: 'canonicalUrl', type: 'text', required: true, unique: true },
    { name: 'externalId', type: 'text' },
    { name: 'provider', type: 'text' },
    { name: 'sourceName', type: 'text' },
    { name: 'sourceHomePage', type: 'text' },
    { name: 'imageUrl', type: 'text' },
    { name: 'publishedAt', type: 'date' },
    { name: 'language', type: 'select', options: [
      { label: 'English', value: 'en' }, { label: 'Hindi', value: 'hi' }, { label: 'Other / Unknown', value: 'other' },
    ] },
    { name: 'source', type: 'relationship', relationTo: 'news-sources' },
    { name: 'categories', type: 'relationship', relationTo: 'categories', hasMany: true },
    { name: 'status', type: 'select', defaultValue: 'new', required: true, options: [
      { label: 'New lead', value: 'new' }, { label: 'Under review', value: 'review' },
      { label: 'Verified', value: 'verified' }, { label: 'Assigned to writer', value: 'assigned' },
      { label: 'Published as original coverage', value: 'covered' }, { label: 'Rejected / duplicate', value: 'rejected' },
    ] },
    { name: 'editorNotes', type: 'textarea' },
  ],
  timestamps: true,
}
