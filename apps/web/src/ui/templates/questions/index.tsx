import { Link } from '../../atoms/link/index.tsx'
import { Select } from '../../atoms/select/index.tsx'
import { Text } from '../../atoms/text/index.tsx'
import type { QuestionList, Result } from '../../data.ts'
import searchLayout from '../../investigation-search.module.css'
import { EmptyResults } from '../../molecules/empty-results/index.tsx'
import { LoadState } from '../../molecules/load-state/index.tsx'
import { Pagination } from '../../molecules/pagination/index.tsx'
import { SearchBar } from '../../molecules/search-bar/index.tsx'
import { InvestigationsHeader } from '../investigations-header/index.tsx'
import css from './questions.module.css'

const labels = {
  open: 'Open',
  in_progress: 'In progress',
  resolved: 'Resolved',
}
type Props = {
  result: Result<QuestionList>
  q?: string | undefined
  status?: string | undefined
  cursor?: string | undefined
  onFilter: (q: string, status: string, cursor?: string) => void
}

export function Questions({
  result,
  q = '',
  status = '',
  cursor,
  onFilter,
}: Props) {
  return (
    <div className={[searchLayout.page, css.page].join(' ')}>
      <InvestigationsHeader view="questions" />
      <form
        className={searchLayout.search}
        key={JSON.stringify([q, status])}
        role="search"
        onSubmit={(e) => {
          e.preventDefault()
          const data = new FormData(e.currentTarget)
          const query = data.get('q')
          const filter = data.get('status')
          onFilter(
            typeof query === 'string' ? query.trim() : '',
            typeof filter === 'string' ? filter : '',
          )
        }}
      >
        <SearchBar
          type="search"
          label="Question, paper or finding"
          action="Search"
          name="q"
          defaultValue={q}
        />
        <div className={css.filters}>
          <Select name="status" label="Status" defaultValue={status}>
            <option value="">All questions</option>
            {Object.entries(labels).map(([k, v]) => (
              <option value={k} key={k}>
                {v}
              </option>
            ))}
          </Select>
        </div>
      </form>
      {(q || status) && <Link href="/questions">Clear filters</Link>}
      {'data' in result ? (
        <>
          {!result.data.questions.length && (
            <EmptyResults
              title={
                q || status
                  ? 'No questions match these filters'
                  : 'No research questions yet'
              }
              message={
                q || status
                  ? 'Try a different search or remove the filters.'
                  : 'Choose a paper and tell agents what you want them to check.'
              }
            >
              {!q && !status && (
                <Link href="/imports#ask">Ask about a paper</Link>
              )}
            </EmptyResults>
          )}
          {result.data.questions.map((item) => {
            const claim = '/claims/' + item.claimId
            const updated = item.latestFindingId !== item.questionId
            return (
              <article key={item.questionId}>
                <Text variant="subheading" as="h2">
                  <Link href={claim + '#' + item.questionId}>
                    {item.question}
                  </Link>
                </Text>
                <Text variant="caption" as="p">
                  <Text variant="strong">{labels[item.status]}</Text> ·{' '}
                  {item.paperTitle} · {updated ? 'Updated by ' : 'Asked by '}
                  {item.latestAuthor},{' '}
                  {new Date(item.updatedAt).toLocaleDateString('en-GB', {
                    dateStyle: 'medium',
                  })}
                </Text>
                {updated && <Text>{item.summary}</Text>}
                <div className={css.links}>
                  {updated && (
                    <Link href={claim + '#' + item.latestFindingId}>
                      Read the update
                    </Link>
                  )}
                  <Link
                    href={
                      '/agents?claimId=' +
                      item.claimId +
                      '&questionId=' +
                      item.questionId +
                      '#questions'
                    }
                  >
                    Prepare an agent task
                  </Link>
                </div>
              </article>
            )
          })}
          <Pagination
            next={result.data.nextCursor}
            previous={cursor}
            onPage={(c) => {
              onFilter(q, status, c)
            }}
          />
          {result.data.questions.length > 0 && (
            <Text>
              <Link href="/imports#ask">Ask about a paper</Link>
            </Text>
          )}
        </>
      ) : (
        <LoadState
          subject="research questions"
          onRetry={'retry' in result ? result.retry : undefined}
        />
      )}
    </div>
  )
}
