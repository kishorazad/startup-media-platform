import type { Access, CollectionConfig, Where } from 'payload'
import { isStaffUser, staffOnlyAccess } from '@/access/roles'
import { revalidatePath, revalidateTag } from 'next/cache'

const publishedOrStaff: Access = ({ req }) => {
  if (isStaffUser(req.user)) return true
  const where: Where = { _status: { equals: 'published' } }
  return where
}

export const Videos: CollectionConfig<'videos'> = {
  slug: 'videos',
  access: { create: staffOnlyAccess, delete: staffOnlyAccess, read: publishedOrStaff, update: staffOnlyAccess },
  admin: {
    group: 'Video Studio',
    description: 'Founder interviews, explainers, event recordings, podcasts and partner-channel videos.',
    useAsTitle: 'title',
    defaultColumns: ['title', 'provider', 'videoType', 'publishedAt', '_status'],
  },
  hooks: {
    afterChange: [({ doc }) => {
      revalidatePath('/')
      revalidatePath('/videos')
      revalidateTag('homepage-content', 'max')
      if (doc.slug) revalidatePath(`/videos/${doc.slug}`)
      return doc
    }],
    afterDelete: [({ doc }) => {
      revalidatePath('/')
      revalidatePath('/videos')
      revalidateTag('homepage-content', 'max')
      if (doc?.slug) revalidatePath(`/videos/${doc.slug}`)
      return doc
    }],
  },
  fields: [
    { name: 'title', type: 'text', localized: true, required: true },
    { name: 'slug', type: 'text', required: true, unique: true, index: true },
    { name: 'description', type: 'textarea', localized: true },
    { name: 'provider', type: 'select', required: true, defaultValue: 'youtube', options: [
      { label: 'YouTube', value: 'youtube' }, { label: 'Vimeo', value: 'vimeo' },
    ] },
    { name: 'videoId', type: 'text', admin: { description: 'YouTube or Vimeo ID. Leave blank for a scheduled placeholder.' } },
    { name: 'videoUrl', type: 'text' },
    { name: 'thumbnailUrl', type: 'text' },
    { name: 'channelName', type: 'text' },
    { name: 'videoType', type: 'select', defaultValue: 'interview', options: [
      { label: 'Founder interview', value: 'interview' },
      { label: 'Explainer', value: 'explainer' },
      { label: 'Event coverage', value: 'event' },
      { label: 'Podcast', value: 'podcast' },
      { label: 'Short video', value: 'short' },
      { label: 'News bulletin', value: 'bulletin' },
    ] },
    { name: 'categories', type: 'relationship', relationTo: 'categories', hasMany: true },
    { name: 'publishedAt', type: 'date' },
  ],
  versions: { drafts: true, maxPerDoc: 20 },
  timestamps: true,
}
