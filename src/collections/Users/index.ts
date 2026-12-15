import type { CollectionConfig } from 'payload'

import {
  canModerateCommunity,
  canWriteStories,
  isAdminUser,
  isStaffUser,
  usersCreateAccess,
  usersReadAccess,
  usersUpdateAccess,
} from '../../access/roles'

export const Users: CollectionConfig = {
  slug: 'users',
  access: {
    admin: ({ req }) => canWriteStories(req.user) || canModerateCommunity(req.user),
    create: usersCreateAccess,
    delete: ({ req }) => isAdminUser(req.user),
    read: usersReadAccess,
    update: usersUpdateAccess,
  },
  admin: {
    group: 'Team',
    description: 'Manage administrators, editors, contributors and registered community readers.',
    hidden: ({ user }) => !user || !['admin', 'editor'].includes((user as { role?: string }).role || ''),
    defaultColumns: ['name', 'email', 'role', 'invitationSentAt', 'updatedAt'],
    useAsTitle: 'name',
  },
  auth: true,
  fields: [
    { name: 'name', type: 'text' },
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
        { label: 'Community Reader', value: 'reader' },
        { label: 'Community Moderator', value: 'community-moderator' },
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
    {
      name: 'invitationSentAt',
      type: 'date',
      admin: {
        position: 'sidebar',
        readOnly: true,
        description: 'Date the Startup Media account invitation email was sent.',
      },
      access: {
        update: () => false,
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
            nextData.role = 'admin'
          } else if (!isAdminUser(req.user)) {
            nextData.role = 'reader'
          }
        } else if (!isAdminUser(req.user)) {
          delete nextData.role
        }
        return nextData
      },
    ],
    afterChange: [
      async ({ doc, operation, req }) => {
        const context = req.context as Record<string, unknown> | undefined
        if (context?.skipEditorialInvitationEmail) return doc
        if (operation !== 'create' && operation !== 'update') return doc
        if (!doc.email || doc.role === 'admin' || doc.invitationSentAt) return doc
        if (!['editor', 'author', 'co-author'].includes(doc.role || '')) return doc
        if (!process.env.RESEND_API_KEY) {
          req.payload.logger.warn('RESEND_API_KEY is not configured; editorial invitation email was not sent.')
          return doc
        }
        const siteURL = (process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000').replace(/\/$/, '')
        const loginURL = siteURL + '/admin'
        const displayName = doc.name || 'there'
        const roleLabel = doc.role === 'co-author' ? 'Co-Author' : doc.role[0].toUpperCase() + doc.role.slice(1)
        try {
          await req.payload.sendEmail({
            to: doc.email,
            subject: 'Your Startup Media editorial account',
            text: [
              'Hello ' + displayName + ',',
              '',
              'Your Startup Media ' + roleLabel + ' account has been created.',
              'Sign in to the editorial workspace: ' + loginURL,
              '',
              'Use the Forgot Password link on the login screen if you need to set or reset your password.',
              'If you were not expecting this invitation, please contact the Startup Media administrator.',
            ].join('\n'),
            html: '<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#17211c"><div style="background:#086b4c;color:white;padding:24px;border-radius:12px 12px 0 0"><strong style="font-size:22px">Startup Media</strong><div style="font-size:12px;opacity:.85;margin-top:4px">EDITORIAL WORKSPACE</div></div><div style="padding:28px;border:1px solid #e5e7eb;border-top:0;border-radius:0 0 12px 12px"><h1 style="font-size:24px">Welcome, ' + displayName + '</h1><p>Your Startup Media <strong>' + roleLabel + '</strong> account has been created.</p><p><a href="' + loginURL + '" style="display:inline-block;background:#086b4c;color:white;padding:12px 18px;border-radius:24px;text-decoration:none;font-weight:bold">Open editorial workspace</a></p><p>Use the <strong>Forgot Password</strong> link on the login screen if you need to set or reset your password.</p><p style="font-size:12px;color:#66736c">If you were not expecting this invitation, contact the Startup Media administrator.</p></div></div>',
          })
          await req.payload.update({
            collection: 'users',
            id: doc.id,
            data: { invitationSentAt: new Date().toISOString() },
            depth: 0,
            overrideAccess: true,
            context: { skipEditorialInvitationEmail: true },
          })
          const notify = process.env.EDITORIAL_NOTIFICATION_EMAIL
          if (notify) {
            await req.payload.sendEmail({
              to: notify,
              subject: 'Startup Media: editorial account invited',
              text: 'An editorial account was invited: ' + doc.email + ' (' + roleLabel + ').',
            })
          }
        } catch (error) {
          req.payload.logger.error({ err: error, msg: 'Could not send Startup Media editorial invitation email.' })
        }
        return doc
      },
    ],
  },
  timestamps: true,
}
