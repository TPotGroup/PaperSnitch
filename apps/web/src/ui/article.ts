import type { Match } from './molecules/image-match/index.tsx'
import type { Comparison } from './molecules/risk-comparison/index.tsx'
import type { Share } from './molecules/share-grid/index.tsx'

export type Article = {
  slug: string
  title: string
  summary: string
  subject: string
  status: string
  published: string
  body: string
  guide?: boolean
  comparison?: Comparison
  matches?: [Match, ...Match[]]
  share?: Share
}
