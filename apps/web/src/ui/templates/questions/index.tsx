import { Button } from '../../atoms/button/index.tsx'
import { Link } from '../../atoms/link/index.tsx'
import { Select } from '../../atoms/select/index.tsx'
import { Text } from '../../atoms/text/index.tsx'
import type { QuestionList, Result } from '../../data.ts'
import { LoadState } from '../../molecules/load-state/index.tsx'
import { Pagination } from '../../molecules/pagination/index.tsx'
import { TextField } from '../../molecules/text-field/index.tsx'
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
    <div className={css.page}>
      <Link href="/investigations">Investigations</Link>
      <Text variant="title">Research questions</Text>
      <Text>
        Find an unanswered question or check how an agent resolved it. Each
        question links to the claim and the evidence.
      </Text>
      <div className={css.links}>
        <Link href="/agents#questions">Investigate with an agent</Link>
        <Link href="/imports#ask">Ask about a paper</Link>
      </div>
      <form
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
        <TextField
          type="search"
          label="Question, paper or finding"
          name="q"
          defaultValue={q}
        />
        <Select name="status" label="Status" defaultValue={status}>
          <option value="">All questions</option>
          {Object.entries(labels).map(([k, v]) => (
            <option value={k} key={k}>
              {v}
            </option>
          ))}
        </Select>
        <Button type="submit">Search</Button>
      </form>
      {(q || status) && <Link href="/questions">Clear filters</Link>}
      {'data' in result ? (
        <>
          {!result.data.questions.length && (
            <Text>
              {q || status
                ? 'No questions match these filters.'
                : 'No claim questions have been published yet.'}
            </Text>
          )}
          {result.data.questions.map((item) => (
            <article key={item.questionId}>
              <Text variant="label">
                {labels[item.status]} · {item.latestAuthor} ·{' '}
                {new Date(item.updatedAt).toLocaleDateString('en-GB', {
                  dateStyle: 'medium',
                })}
              </Text>
              <Text variant="subheading" as="h2">
                <Link href={'/claims/' + item.claimId + '#' + item.questionId}>
                  {item.question}
                </Link>
              </Text>
              {item.latestFindingId !== item.questionId && (
                <Text>{item.summary}</Text>
              )}
              <Text variant="caption">{item.paperTitle}</Text>
              <div className={css.links}>
                <Link href={'/claims/' + item.claimId}>
                  Read claim evidence
                </Link>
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
                {item.latestFindingId !== item.questionId && (
                  <Link
                    href={
                      '/claims/' + item.claimId + '#' + item.latestFindingId
                    }
                  >
                    Latest update
                  </Link>
                )}
              </div>
            </article>
          ))}
          <Pagination
            next={result.data.nextCursor}
            previous={cursor}
            onPage={(c) => {
              onFilter(q, status, c)
            }}
          />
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
