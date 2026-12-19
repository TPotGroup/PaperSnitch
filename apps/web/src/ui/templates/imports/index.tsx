import type { ImportReceipt, PaperProposal } from '@papersnitch/contracts'
import { useRef } from 'react'
import { Icon } from '../../atoms/icon/index.tsx'
import { Link } from '../../atoms/link/index.tsx'
import { Text } from '../../atoms/text/index.tsx'
import type { Paper, Result } from '../../data.ts'
import { AuthorList } from '../../molecules/author-list/index.tsx'
import { Feedback } from '../../molecules/feedback/index.tsx'
import { LoadState } from '../../molecules/load-state/index.tsx'
import { ImportForm } from '../../organisms/import-form/index.tsx'
import css from './imports.module.css'

type Props = {
  onSubmit: (proposal: PaperProposal) => void
  submission: 'idle' | 'pending' | 'failed'
  receipt?: Result<ImportReceipt> | undefined
  paper?: Result<Paper> | undefined
  lastJob?: string | undefined
}

const reasons = {
  'missing-pdf': 'PubMed Central has no PDF that we can add to the library.',
  'missing-record':
    'Check the DOI or PMC ID against the original paper and try again.',
  'missing-title': 'The source does not list a title for this paper.',
  'unreadable-pdf': 'We could not read the PDF from PubMed Central.',
  'unclear-version': 'We could not confirm which version of the paper to add.',
  'missing-or-unsupported-licence':
    'We could not confirm that the paper has a CC BY 4.0 licence.',
  'unclear-exclusions':
    'We could not confirm that the licence covers all content in the PDF.',
  'missing-attribution':
    'The source does not give enough information to credit the authors.',
  'missing-evidence':
    'The source does not give enough information to verify this PDF.',
  'conflicting-identifiers': 'The DOI and PMC ID point to different papers.',
  'lease-expired': 'The last attempt took too long.',
  'import-failed': 'We could not finish the import.',
}

function Available({
  receipt,
  paper,
}: {
  receipt: Extract<ImportReceipt, { paperId: string }>
  paper: Props['paper']
}) {
  const details = paper && 'data' in paper ? paper.data : undefined
  return (
    <>
      <div className={css.success} role="status">
        <Icon name="check" />
        {receipt.state === 'existing'
          ? 'Already in the library'
          : 'Added to the library'}
      </div>
      <Text variant="title">{details?.title ?? receipt.ref}</Text>
      {details ? (
        <>
          <AuthorList authors={details.authors} />
          <Text variant="caption">
            {[
              details.journal,
              details.published?.slice(0, 4),
              receipt.ref,
              String(details.pageCount) +
                (details.pageCount === 1 ? ' page' : ' pages'),
            ]
              .filter(Boolean)
              .join(' · ')}
          </Text>
        </>
      ) : (
        <LoadState
          subject="the paper details"
          onRetry={paper && 'retry' in paper ? paper.retry : undefined}
        />
      )}
      <div className={css.actions}>
        <Link className={css.open} href={'/papers/' + receipt.paperId}>
          <Icon name="read" /> Open paper
        </Link>
        <Link href="/imports">Import another paper</Link>
      </div>
    </>
  )
}

export function Imports({
  onSubmit,
  submission,
  receipt,
  paper,
  lastJob,
}: Props) {
  const reveal = useRef(false)
  const current = receipt && 'data' in receipt ? receipt.data : undefined
  const needsCorrection = current?.state === 'rejected'
  const waiting = current?.state === 'queued' || current?.state === 'retry'
  const reason =
    current && 'reason' in current && current.reason
      ? reasons[current.reason]
      : undefined
  const pmc = current?.ref.startsWith('PMC')
  return (
    <div className={css.layout}>
      {receipt && (
        <section
          key={current?.jobId}
          className={css.result}
          aria-label="Import status"
          aria-live="polite"
          id="receipt"
          tabIndex={-1}
          ref={(node) => {
            if (!node || !reveal.current || !current || submission !== 'idle')
              return
            reveal.current = false
            node.focus({ preventScroll: true })
            node.scrollIntoView({ block: 'nearest' })
          }}
        >
          {!current ? (
            <>
              <LoadState
                subject="the import status"
                onRetry={'retry' in receipt ? receipt.retry : undefined}
              />
              {'retry' in receipt && (
                <Link href="/imports">Return to imports</Link>
              )}
            </>
          ) : 'paperId' in current ? (
            <Available receipt={current} paper={paper} />
          ) : waiting ? (
            <>
              <Text variant="title">Import in progress</Text>
              <Text variant="label">{current.ref}</Text>
              <Text>
                {current.state === 'retry'
                  ? (reason ? reason + ' ' : '') +
                    'We will try again automatically.'
                  : 'We are checking whether we can add this paper to the library. This page updates automatically.'}
              </Text>
              <Link href="/imports">Import another paper</Link>
            </>
          ) : (
            <>
              <Text variant="title">
                {needsCorrection ? 'Paper not found' : 'Import on hold'}
              </Text>
              {!needsCorrection && <Text variant="label">{current.ref}</Text>}
              <Feedback
                state={needsCorrection ? 'error' : 'warning'}
                messages={{
                  error: reason ?? 'Check the reference and try again.',
                  warning:
                    reason ?? 'We could not verify this paper for the library.',
                }}
              />
              {!needsCorrection && (
                <div className={css.actions}>
                  <Link
                    newTab
                    href={
                      pmc
                        ? 'https://pmc.ncbi.nlm.nih.gov/articles/' +
                          current.ref +
                          '/'
                        : 'https://doi.org/' + current.ref
                    }
                  >
                    {pmc
                      ? 'View on PubMed Central'
                      : 'View on the publisher’s site'}
                  </Link>
                  <Link href="/imports">Import another paper</Link>
                </div>
              )}
            </>
          )}
        </section>
      )}
      {(!receipt || needsCorrection) && (
        <>
          {!receipt && <Text variant="title">Import a paper</Text>}
          <div className={css.panel}>
            <ImportForm
              key={current?.jobId}
              initialRef={current?.ref}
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
                    'We could not confirm the import. Check your connection and try again.',
                }}
              />
            )}
          </div>
          <Text variant="caption">
            We can add original journal PDFs from PubMed Central when the CC BY
            4.0 licence covers the whole paper.
          </Text>
          {!receipt && lastJob && (
            <Link href={'/imports?job=' + lastJob}>
              View the last import from this tab
            </Link>
          )}
        </>
      )}
    </div>
  )
}
