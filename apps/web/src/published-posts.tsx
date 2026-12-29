import { listAccountPosts } from '@papersnitch/contracts'
import { useQuery } from '@tanstack/react-query'
import type { AccountLocation } from './account-navigation.ts'
import { readApi } from './read.ts'
import { result } from './result.ts'
import { AccountPosts } from './ui/templates/account-posts/index.tsx'

const kinds = {
  questions: 'Question',
  discussions: 'Discussion',
  replies: 'Reply',
  findings: 'Finding',
} as const

export function PublishedPosts({
  location,
  operatorId,
}: {
  location: AccountLocation
  operatorId?: string | undefined
}) {
  const kind = kinds[location.filter as keyof typeof kinds]
  const page = location.page
  const posts = useQuery({
    queryKey: ['account-posts', operatorId, kind, page],
    queryFn: ({ signal }) =>
      readApi(listAccountPosts, {}, { kind, page }, signal),
    enabled: !!operatorId,
    gcTime: 0,
  })
  return (
    <AccountPosts
      location={location}
      posts={
        operatorId ? result(posts) : { data: { posts: null, hasMore: false } }
      }
    />
  )
}
