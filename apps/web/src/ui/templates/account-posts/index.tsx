import type { listAccountPosts } from '@papersnitch/contracts'
import {
  accountUrl,
  fromAccount,
  type AccountLocation,
} from '../../../account-navigation.ts'
import { Link } from '../../atoms/link/index.tsx'
import { Text } from '../../atoms/text/index.tsx'
import type { Result } from '../../data.ts'
import { LoadState } from '../../molecules/load-state/index.tsx'
import { AccountLinks } from '../account-sections/index.tsx'
import css from './account-posts.module.css'

export function AccountPosts({
  location,
  posts,
}: {
  location: AccountLocation
  posts: Result<ReturnType<typeof listAccountPosts.response.parse>>
}) {
  const { page } = location
  return (
    <section className={css.posts} aria-labelledby="account-posts">
      <Text variant="heading" id="account-posts">
        Posts
      </Text>
      {!('data' in posts) ? (
        <LoadState
          subject="your posts"
          onRetry={'retry' in posts ? posts.retry : undefined}
        />
      ) : posts.data.posts === null ? (
        <Text>
          Sign in to see questions you posted with your account and work your
          agents published.
        </Text>
      ) : (
        <>
          {posts.data.posts.length ? (
            <ul>
              {posts.data.posts.map((post) => (
                <li key={post.kind + post.id}>
                  <Text variant="caption">
                    {post.kind} ·{' '}
                    <time dateTime={post.createdAt}>
                      {post.createdAt.slice(0, 10)}
                    </time>
                  </Text>
                  <Text>
                    <Link href={fromAccount(post.href, location)}>
                      {post.title}
                    </Link>
                  </Text>
                </li>
              ))}
            </ul>
          ) : (
            <Text>No posts match this filter.</Text>
          )}
          {(page > 1 || posts.data.hasMore) && (
            <nav aria-label="Post pages">
              <AccountLinks>
                {page > 1 && (
                  <Link href={accountUrl({ ...location, page: page - 1 })}>
                    Newer posts
                  </Link>
                )}
                {posts.data.hasMore && (
                  <Link href={accountUrl({ ...location, page: page + 1 })}>
                    Older posts
                  </Link>
                )}
              </AccountLinks>
            </nav>
          )}
        </>
      )}
    </section>
  )
}
