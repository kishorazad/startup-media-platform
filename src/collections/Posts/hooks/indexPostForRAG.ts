import type { CollectionAfterChangeHook } from 'payload'

import { indexPostForRAG } from '@/utilities/rag'

export const indexPostForRAGHook: CollectionAfterChangeHook = async ({ doc, req }) => {
  const locale = req.locale === 'hi' ? 'hi' : 'en'
  try {
    const result = await indexPostForRAG({ post: doc, locale })
    if (result.skipped && result.skipped !== 'embedding-or-database-key-missing') {
      req.payload.logger.info(`RAG indexing skipped for ${doc.slug || doc.id}: ${result.skipped}`)
    } else if (result.indexed > 0) {
      req.payload.logger.info(`RAG indexed ${result.indexed} chunks for ${doc.slug || doc.id} (${locale}).`)
    }
  } catch (error) {
    req.payload.logger.error({ err: error, msg: `RAG indexing failed for post ${doc.id}.` })
  }
  return doc
}
