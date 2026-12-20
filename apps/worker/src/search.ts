import {
  claimSearch,
  pauseProvider,
  queueSearchPage,
  retrySearch,
  type Database,
} from '@papersnitch/db'
import { ProviderDelay, searchPmc } from '@papersnitch/providers'

export async function runSearch(db: Database, provision = false) {
  const search = await claimSearch(db, provision)
  if (!search) return
  try {
    await queueSearchPage(db, search, await searchPmc(search))
  } catch (error) {
    if (error instanceof ProviderDelay)
      await pauseProvider(db, 'europe-pmc', error.seconds)
    await retrySearch(db, search)
    console.error('Search failed. The worker will retry.', search.id)
  }
}
