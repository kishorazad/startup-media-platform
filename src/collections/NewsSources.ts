import type { CollectionConfig } from 'payload'
import { isAdminUser, isStaffUser, staffOnlyAccess } from '@/access/roles'

export const NewsSources: CollectionConfig<'news-sources'> = {
  slug: 'news-sources',
  access: {
    create: staffOnlyAccess,
    delete: ({ req }) => isAdminUser(req.user),
    read: ({ req }) => isStaffUser(req.user),
    update: staffOnlyAccess,
  },
  admin: {
    group: 'Newsroom',
    description: 'Configure licensed publisher RSS feeds, GNews / NewsAPI searches and video channels. Times of India free RSS is personal/non-commercial only; commercial use requires Times Content syndication permission. Credentials stay in Vercel environment variables.',
    useAsTitle: 'name',
    defaultColumns: ['name', 'sourceType', 'language', 'active', 'lastFetchedAt'],
    hidden: ({ user }) => !user || !['admin', 'editor'].includes((user as { role?: string }).role || ''),
  },
  fields: [
    { name: 'name', type: 'text', required: true },
    { name: 'sourceType', type: 'select', required: true, options: [
      { label: 'RSS feed', value: 'rss' },
      { label: 'GNews API', value: 'gnews' },
      { label: 'NewsAPI', value: 'newsapi' },
      { label: 'YouTube channel', value: 'youtube' },
    ] },
    { name: 'homepageUrl', type: 'text' },
    { name: 'feedUrl', type: 'text', admin: { description: 'Publisher-approved HTTPS RSS/Atom URL.' } },
    { name: 'searchQuery', type: 'text', admin: { description: 'Search query for GNews or NewsAPI.' } },
    { name: 'youtubeChannelId', type: 'text', admin: { description: 'YouTube channel ID. Uses its public RSS feed.' } },
    { name: 'language', type: 'select', defaultValue: 'en', options: [
      { label: 'English', value: 'en' }, { label: 'Hindi', value: 'hi' },
    ] },
    { name: 'country', type: 'text', defaultValue: 'in' },
    { name: 'category', type: 'relationship', relationTo: 'categories' },
    { name: 'showOnHomepage', type: 'checkbox', defaultValue: false },
    { name: 'active', type: 'checkbox', defaultValue: true },
    { name: 'lastFetchedAt', type: 'date', admin: { readOnly: true } },
    { name: 'lastFetchStatus', type: 'textarea', admin: { readOnly: true } },
  ],
  timestamps: true,
}
