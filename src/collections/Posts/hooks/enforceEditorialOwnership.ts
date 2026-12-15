import type { CollectionBeforeChangeHook } from 'payload'

import { canWriteStories, isStaffUser } from '@/access/roles'

export const enforceEditorialOwnership: CollectionBeforeChangeHook = ({
  data,
  operation,
  req,
}) => {
  if (!req.user || !canWriteStories(req.user)) return data

  if (!isStaffUser(req.user)) {
    // New articles written by authors/co-authors are automatically assigned to them.
    if (operation === 'create') {
      data.authors = [req.user.id]
    }

    // Writers submit drafts; only editors and administrators can publish.
    data._status = 'draft'
  }

  return data
}
