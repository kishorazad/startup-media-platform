import type { CollectionAfterChangeHook } from 'payload'
import type { Post } from '@/payload-types'
import { sendNewsPush } from '@/utilities/sendNewsPush'

export const notifyReadersForPublishedPost: CollectionAfterChangeHook<Post> = async ({
  doc,
  previousDoc,
  req,
}) => {
  if (doc._status !== 'published' || previousDoc?._status === 'published') return doc
  if (!process.env.FIREBASE_SERVICE_ACCOUNT_JSON || !process.env.POSTGRES_URL) return doc

  try {
    const categoryIDs = (doc.categories || []).map((item) =>
      typeof item === 'object' && item ? item.id : item,
    ).filter((id): id is number => typeof id === 'number')
    let topics: string[] = []
    if (categoryIDs.length) {
      const categories = await req.payload.find({
        collection: 'categories',
        depth: 0,
        limit: 30,
        overrideAccess: true,
        where: { id: { in: categoryIDs } },
      })
      topics = categories.docs.map((category) => category.slug)
    }
    await sendNewsPush({
      title: doc.title,
      description: doc.meta?.description,
      slug: doc.slug || '',
      topics,
    })
  } catch (error) {
    req.payload.logger.error({ err: error, msg: 'Could not send Startup Media push notification.' })
  }
  return doc
}
