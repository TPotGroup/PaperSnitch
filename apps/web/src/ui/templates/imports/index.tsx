import {
  importState,
  type ImportReceipt,
  type PaperProposal,
} from '@papersnitch/contracts'
import { useCallback, useRef } from 'react'
import { Button } from '../../atoms/button/index.tsx'
import { Link } from '../../atoms/link/index.tsx'
import { Select } from '../../atoms/select/index.tsx'
import { Text } from '../../atoms/text/index.tsx'
import type { Job, Queue, Result } from '../../data.ts'
import { Feedback } from '../../molecules/feedback/index.tsx'
import { LoadState } from '../../molecules/load-state/index.tsx'
import { Pagination } from '../../molecules/pagination/index.tsx'
import { ImportForm } from '../../organisms/import-form/index.tsx'
import css from './imports.module.css'

type Filters = {
  cursor?: string | undefined
  state?: Job['state'] | undefined
  job?: string | undefined
}
type Props = {
  filters: Filters
  onChange: (filters: Filters) => void
  onSubmit: (proposal: PaperProposal) => void
  submission: 'idle' | 'pending' | 'failed'
  queue: Result<Queue>
  receipt: Result<ImportReceipt> | undefined
}
const statuses = {
  queued: 'Queued',
  retry: 'Will retry',
  held: 'Held for review',
  rejected: 'Rejected',
  published: 'Published',
  existing: 'Already in library',
}
const reasons = {
  'missing-pdf': 'The source has no PDF.',
  'missing-record': 'The source has no matching record.',
  'missing-title': 'The source did not supply a title.',
  'unreadable-pdf': 'The PDF could not be read.',
  'unclear-version': 'The source did not verify a new version.',
  'missing-or-unsupported-licence': 'We could not verify a CC BY 4.0 licence.',
  'unclear-exclusions': 'Reuse rights for all material are unclear.',
  'missing-attribution': 'Attribution information is incomplete.',
  'missing-evidence': 'The source did not supply enough evidence.',
  'conflicting-identifiers': 'The source identifiers disagree.',
  'lease-expired': 'The previous attempt timed out.',
  'import-failed': 'The import could not finish.',
}
function Receipt({ receipt }: { receipt: ImportReceipt }) {
  const { state, jobId } = receipt
  const detail =
    'reason' in receipt && receipt.reason ? reasons[receipt.reason] : ''
  return (
    <section
      className={css.receipt}
      aria-label="Import receipt"
      aria-live="polite"
    >
      <Text variant="subheading" as="h2">
        {statuses[state]}
      </Text>
      <Text variant="label">{receipt.ref}</Text>
      {'paperId' in receipt ? (
        <>
          <Feedback
            state="success"
            messages={{
              success:
                state === 'existing'
                  ? 'The library already has this paper.'
                  : 'The paper is now available.',
            }}
          />
          <Link href={'/papers/' + receipt.paperId}>Open paper</Link>
        </>
      ) : state === 'queued' || state === 'retry' ? (
        <Text>
          {detail} The request is public. This receipt updates automatically.
        </Text>
      ) : (
        <Feedback
          state={state === 'held' ? 'warning' : 'error'}
          messages={{
            warning: detail + ' A curator must review this request.',
            error: detail + ' Check the identifier before you submit it again.',
          }}
        />
      )}
      <Text variant="caption">Receipt {jobId}</Text>
    </section>
  )
}
export function Imports({
  filters,
  onChange,
  onSubmit,
  submission,
  queue,
  receipt,
}: Props) {
  const active = filters.job
  const reveal = useRef(false)
  const focusReceipt = useCallback(
    (node: HTMLElement | null) => {
      if (!node || !reveal.current || !receipt) return
      node.focus({ preventScroll: true })
      node.scrollIntoView({
        block: node.offsetHeight > window.innerHeight ? 'start' : 'nearest',
      })
      if (!('loading' in receipt)) reveal.current = false
    },
    [receipt],
  )
  return (
    <div className={css.layout}>
      <div className={css.column}>
        <Text variant="title">Import a paper</Text>
        <Text>
          Anyone can see the reference and its status. We check the source,
          version and reuse rights before publication.
        </Text>
        <div className={css.panel}>
          <ImportForm
            onSubmit={(proposal) => {
              reveal.current = true
              onSubmit(proposal)
            }}
            pending={submission === 'pending'}
          />
          {submission === 'failed' && (
            <Feedback
              state="error"
              messages={{
                error:
                  'No receipt arrived. Check the public queue before you try again.',
              }}
            />
          )}
        </div>
        <div ref={focusReceipt} id="receipt" tabIndex={-1}>
          {receipt &&
            ('data' in receipt ? (
              <Receipt receipt={receipt.data} />
            ) : (
              <LoadState
                subject="the receipt"
                onRetry={'retry' in receipt ? receipt.retry : undefined}
              />
            ))}
        </div>
        <Text variant="caption">
          The library accepts original journal PDFs with a CC BY 4.0 licence
          that covers all material.
        </Text>
      </div>
      <section className={css.column}>
        <div className={css.heading}>
          <Text variant="heading">Public queue</Text>
          <Select
            label="Status"
            value={filters.state ?? ''}
            onChange={(e) => {
              onChange({
                state: importState.safeParse(e.currentTarget.value).data,
                job: active,
              })
            }}
          >
            <option value="">All requests</option>
            {importState.options.map((state) => (
              <option key={state} value={state}>
                {statuses[state]}
              </option>
            ))}
          </Select>
        </div>
        {'data' in queue ? (
          <div>
            {queue.data.imports.length === 0 && (
              <Text role="status">No requests on this page.</Text>
            )}
            {queue.data.imports.map((job) => (
              <Button
                key={job.jobId}
                variant="quiet"
                className={css.row}
                aria-current={active === job.jobId}
                onClick={() => {
                  reveal.current = true
                  onChange({ ...filters, job: job.jobId })
                  if (active === job.jobId)
                    focusReceipt(document.getElementById('receipt'))
                }}
              >
                <span>
                  {job.ref}
                  <Text variant="caption" as="small">
                    {job.jobId.slice(0, 8)}
                  </Text>
                </span>
                <Text variant="label">{statuses[job.state]}</Text>
              </Button>
            ))}
            <Pagination
              previous={filters.cursor}
              next={queue.data.nextCursor}
              onPage={(cursor) => {
                onChange({ ...filters, cursor })
              }}
            />
          </div>
        ) : (
          <LoadState
            subject="the public queue"
            onRetry={'retry' in queue ? queue.retry : undefined}
          />
        )}
      </section>
    </div>
  )
}
