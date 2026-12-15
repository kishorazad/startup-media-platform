import { createHash, randomBytes } from 'node:crypto'
import type { CollectionConfig } from 'payload'

import { isAdminUser, staffOnlyAccess } from '@/access/roles'

export const Subscribers: CollectionConfig = {
  slug: 'subscribers',
  access: {
    create: staffOnlyAccess,
    read: staffOnlyAccess,
    update: staffOnlyAccess,
    delete: ({ req }) => isAdminUser(req.user),
  },
  admin: {
    group: 'Audience',
    description: 'Newsletter subscribers, consent and email confirmation status.',
    useAsTitle: 'email',
    defaultColumns: ['email', 'name', 'status', 'source', 'subscribedAt', 'confirmedAt'],
  },
  fields: [
    {
      name: 'email',
      type: 'email',
      required: true,
      unique: true,
    },
    {
      name: 'name',
      type: 'text',
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'pending',
      options: [
        { label: 'Pending confirmation', value: 'pending' },
        { label: 'Confirmed', value: 'confirmed' },
        { label: 'Unsubscribed', value: 'unsubscribed' },
      ],
    },
    {
      name: 'source',
      type: 'select',
      defaultValue: 'admin',
      options: [
        { label: 'Website', value: 'website' },
        { label: 'Admin panel', value: 'admin' },
        { label: 'Import', value: 'import' },
      ],
    },
    {
      name: 'consentGiven',
      type: 'checkbox',
      defaultValue: false,
      label: 'Subscriber consent received',
    },
    {
      name: 'consentAt',
      type: 'date',
      admin: { readOnly: true },
    },
    {
      name: 'subscribedAt',
      type: 'date',
      defaultValue: () => new Date().toISOString(),
    },
    {
      name: 'confirmedAt',
      type: 'date',
      admin: { readOnly: true },
    },
    {
      name: 'confirmationTokenHash',
      type: 'text',
      admin: { hidden: true },
    },
    {
      name: 'confirmationExpiresAt',
      type: 'date',
      admin: { hidden: true },
    },
  ],
  hooks: {
    afterChange: [
      async ({ doc, operation, req }) => {
        const context = req.context as Record<string, unknown> | undefined
        if (context?.skipSubscriberConfirmation) return doc
        if (operation !== 'create' && operation !== 'update') return doc
        if (doc.status !== 'pending' || !doc.consentGiven || !doc.email) return doc

        if (!process.env.RESEND_API_KEY) {
          req.payload.logger.warn('RESEND_API_KEY is not configured; subscriber confirmation email was not sent.')
          return doc
        }

        const token = randomBytes(32).toString('hex')
        const tokenHash = createHash('sha256').update(token).digest('hex')
        const siteURL = (process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000').replace(/\/$/, '')
        const confirmationURL = `${siteURL}/newsletter/confirm?token=${token}`
        const expiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString()
        const displayName = doc.name || 'reader'

        try {
          await req.payload.update({
            collection: 'subscribers',
            id: doc.id,
            data: {
              confirmationTokenHash: tokenHash,
              confirmationExpiresAt: expiresAt,
            },
            depth: 0,
            overrideAccess: true,
            context: { skipSubscriberConfirmation: true },
          })

          await req.payload.sendEmail({
            to: doc.email,
            subject: 'Confirm your Startup Media newsletter subscription',
            text: [
              `Hello ${displayName},`,
              '',
              'Please confirm that you want to receive the Startup Media newsletter.',
              confirmationURL,
              '',
              'This confirmation link expires in 48 hours. If you did not request this, you can ignore this email.',
            ].join('\n'),
            html: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#17211c"><div style="background:#086b4c;color:white;padding:24px;border-radius:12px 12px 0 0"><strong style="font-size:22px">Startup Media</strong><div style="font-size:12px;opacity:.85;margin-top:4px">NEWSLETTER</div></div><div style="padding:28px;border:1px solid #e5e7eb;border-top:0;border-radius:0 0 12px 12px"><h1 style="font-size:24px">Confirm your subscription</h1><p>Hello ${displayName},</p><p>Please confirm that you want to receive the Startup Media newsletter.</p><p><a href="${confirmationURL}" style="display:inline-block;background:#086b4c;color:white;padding:12px 18px;border-radius:24px;text-decoration:none;font-weight:bold">Confirm subscription</a></p><p style="font-size:12px;color:#66736c">This link expires in 48 hours. If you did not request this, you can ignore this email.</p></div></div>`,
          })

          const notify = process.env.EDITORIAL_NOTIFICATION_EMAIL
          if (notify) {
            await req.payload.sendEmail({
              to: notify,
              subject: 'Startup Media: new newsletter subscriber',
              text: `A newsletter confirmation was requested by ${doc.email}. Status: pending confirmation.`,
            })
          }
        } catch (error) {
          req.payload.logger.error({ err: error, msg: 'Could not send newsletter confirmation email.' })
        }

        return doc
      },
    ],
  },
  timestamps: true,
}
