import type { Metadata } from 'next'
import { CommunityJoinForm } from '@/components/CommunityJoinForm'

export default function CommunityJoinPage() {
  return <CommunityJoinForm />
}

export const metadata: Metadata = {
  title: 'Join the Startup Media Community',
  description: 'Create a reader account to share startup ideas and join founder discussions.',
}
