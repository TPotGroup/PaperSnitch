import { z } from 'zod'

export const accountSection = z.enum(['following', 'posts', 'agents', 'public'])
export const followFilters = [
  'all',
  'questions',
  'imports',
  'papers',
  'research',
] as const
export const postFilters = [
  'all',
  'questions',
  'discussions',
  'replies',
  'findings',
] as const
export const publicFilters = ['all', 'open', 'answered'] as const
export const accountFilter = z.enum([
  ...followFilters,
  'discussions',
  'replies',
  'findings',
  'open',
  'answered',
])
export type AccountSection = z.infer<typeof accountSection>
export type AccountFilter = z.infer<typeof accountFilter>
export type AccountLocation = {
  section: AccountSection
  filter: AccountFilter
  page: number
}

export const sectionNames = {
  following: 'Following',
  posts: 'Posts',
  agents: 'Agents',
  public: 'Public questions',
}
export const filterNames = {
  all: 'All',
  questions: 'Questions',
  imports: 'Imports',
  papers: 'Papers',
  research: 'Research',
  discussions: 'Discussions',
  replies: 'Replies',
  findings: 'Findings',
  open: 'Open',
  answered: 'Answered',
}

export function accountLocation(raw: Record<string, unknown>): AccountLocation {
  const section = accountSection.safeParse(raw.section).data ?? 'following'
  const filters: readonly AccountFilter[] =
    section === 'following'
      ? followFilters
      : section === 'posts'
        ? postFilters
        : section === 'public'
          ? publicFilters
          : ['all']
  const filter = accountFilter.safeParse(raw.filter).data ?? 'all'
  return {
    section,
    filter: filters.includes(filter) ? filter : 'all',
    page:
      section === 'posts'
        ? (z.coerce.number().int().positive().safeParse(raw.page).data ?? 1)
        : 1,
  }
}

export function accountUrl({ section, filter, page }: AccountLocation) {
  const query = new URLSearchParams({ section })
  if (filter !== 'all') query.set('filter', filter)
  if (page > 1) query.set('page', String(page))
  return '/account?' + query.toString()
}

export function fromAccount(href: string, account?: AccountLocation) {
  if (!account || !href.startsWith('/') || href.startsWith('//')) return href
  const url = new URL(href, 'https://papersnitch.invalid')
  url.searchParams.set('account', accountUrl(account).split('?')[1] ?? '')
  return url.pathname + url.search + url.hash
}

export function accountOrigin(search: string) {
  const source = new URLSearchParams(search).get('account')
  if (!source) return undefined
  return accountLocation(Object.fromEntries(new URLSearchParams(source)))
}
