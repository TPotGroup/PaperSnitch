import { paperRecords } from '../../../paper-records.ts'
import type { Article } from '../../article.ts'
import { Link } from '../../atoms/link/index.tsx'
import { Text } from '../../atoms/text/index.tsx'
import { ImageMatch } from '../../molecules/image-match/index.tsx'
import { Markdown } from '../../molecules/markdown/index.tsx'
import { RiskComparison } from '../../molecules/risk-comparison/index.tsx'
import { ShareGrid } from '../../molecules/share-grid/index.tsx'
import { repository } from '../../repository.ts'
import css from './article.module.css'

const date = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'long',
  timeZone: 'UTC',
})

export function ArticlePage({ article }: { article: Article }) {
  const { title, summary, subject, status, published, body } = article
  const { comparison, share, matches = [], guide } = article
  const records = paperRecords.filter((paper) => paper.post === article.slug)
  return (
    <article className={css.article}>
      <header>
        <Text variant="title">{title}</Text>
        <Text variant="reading">{summary}</Text>
        <Text variant="caption">
          <time dateTime={published}>{date.format(new Date(published))}</time>
          {' · '}
          {subject}
          {' · '}
          {status}
        </Text>
      </header>
      {records.length > 0 && (
        <section aria-labelledby="post-paper-records">
          <Text variant="heading" id="post-paper-records">
            Paper records
          </Text>
          <ul>
            {records.map((paper) => (
              <li key={paper.slug}>
                <Link href={'/paper-records/' + paper.slug}>{paper.title}</Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {comparison && <RiskComparison {...comparison} />}
      {share && <ShareGrid {...share} />}
      {matches.map((match) => (
        <ImageMatch key={match.title} {...match} />
      ))}
      <div className={css.body}>
        <Markdown source={body} />
      </div>
      <footer>
        <Text>
          {!guide &&
            'Other researchers, journalists and institutions uncovered this case. This article summarises the linked sources. '}
          If something is wrong or out of date,{' '}
          <Link href={repository + '/issues'}>report a problem</Link>.
        </Text>
        {!guide && <Link href="/explore">Back to Explore</Link>}
        {!guide && <Link href="/guide">How to check a scientific paper</Link>}
        <Link href="/imports#ask">Request a check of another paper</Link>
      </footer>
    </article>
  )
}
