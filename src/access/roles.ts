import type { Access } from 'payload'

export type EditorialRole = 'admin' | 'editor' | 'author' | 'co-author'

type RoleUser = {
  id: string | number
  role?: EditorialRole
}

const asRoleUser = (user: unknown): RoleUser | null => {
  if (!user || typeof user !== 'object' || !('id' in user)) return null
  return user as RoleUser
}

export const getEditorialRole = (user: unknown): EditorialRole | undefined =>
  asRoleUser(user)?.role

export const isAdminUser = (user: unknown): boolean =>
  getEditorialRole(user) === 'admin'

export const isStaffUser = (user: unknown): boolean => {
  const role = getEditorialRole(user)
  return role === 'admin' || role === 'editor'
}

export const canWriteStories = (user: unknown): boolean => {
  const role = getEditorialRole(user)
  return role === 'admin' || role === 'editor' || role === 'author' || role === 'co-author'
}

export const staffOnlyAccess: Access = ({ req }) => isStaffUser(req.user)

export const usersReadAccess: Access = ({ req }) => {
  const user = asRoleUser(req.user)
  if (!user) return false
  if (isStaffUser(user)) return true
  return { id: { equals: user.id } }
}

export const usersCreateAccess: Access = async ({ req }) => {
  if (isAdminUser(req.user)) return true
  if (req.user) return false

  // Permit Payload's first-user setup only while the users collection is empty.
  const existingUsers = await req.payload.find({
    collection: 'users',
    depth: 0,
    limit: 1,
    overrideAccess: true,
  })

  return existingUsers.totalDocs === 0
}

export const usersUpdateAccess: Access = ({ req }) => {
  const user = asRoleUser(req.user)
  if (!user) return false
  if (isAdminUser(user)) return true
  return { id: { equals: user.id } }
}

export const postsReadAccess: Access = ({ req }) => {
  const user = asRoleUser(req.user)
  if (!user) return { _status: { equals: 'published' } }
  if (isStaffUser(user)) return true

  return {
    or: [
      { _status: { equals: 'published' } },
      { authors: { contains: user.id } },
    ],
  }
}

export const postsCreateAccess: Access = ({ req }) => canWriteStories(req.user)

export const postsUpdateAccess: Access = ({ req }) => {
  const user = asRoleUser(req.user)
  if (!user) return false
  if (isStaffUser(user)) return true

  // Authors and co-authors may collaborate on their own assigned drafts.
  // Published stories remain under editor/admin control.
  return {
    and: [
      { authors: { contains: user.id } },
      { _status: { not_equals: 'published' } },
    ],
  }
}

export const pagesReadAccess: Access = ({ req }) => {
  if (isStaffUser(req.user)) return true
  return { _status: { equals: 'published' } }
}
