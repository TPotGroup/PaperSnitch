import type { ImportReceipt } from '@papersnitch/contracts'
import { useRef, useState } from 'react'
import { Button } from '../../atoms/button/index.tsx'
import { Icon } from '../../atoms/icon/index.tsx'
import { Link } from '../../atoms/link/index.tsx'
import { Text } from '../../atoms/text/index.tsx'
import type { LibraryResults, Paper, Result } from '../../data.ts'
import { AuthorList } from '../../molecules/author-list/index.tsx'
import { Feedback } from '../../molecules/feedback/index.tsx'
import { LoadState } from '../../molecules/load-state/index.tsx'
import {
  ImportForm,
  type Submission,
} from '../../organisms/import-form/index.tsx'
import css from './imports.module.css'

type Props = {
  onSubmit: (proposal: Submission, mode?: 'revision') => void
  ask?: boolean | undefined
  tracking?: { stored: boolean; following: boolean; onToggle: () => void }
  submission:
    'question-failed' | 'idle' | 'pending' | 'failed' | 'lookup-failed'
  initialRef?: string | undefined
  lookup?: Result<LibraryResults> | undefined
  origin?: string
  copy?: (text: string) => Promise<void>
  receipt?: Result<ImportReceipt> | undefined
  paper?: Result<Paper> | undefined
  lastJob?: string | undefined
}

const reasons = {
  'missing-pdf':
    'PubMed Central has no eligible PDF. Try again when it lists the original journal PDF.',
  'missing-record':
    'Check the DOI or PMC ID against the original paper and try again.',
  'missing-title':
    'The source does not list a title. Try again after the source adds the title.',
  'unreadable-pdf':
    'We could not read the PDF. Check the file on PubMed Central. Try again when a readable copy is available.',
  'unclear-version':
    'We could not verify the version. Check the revision history on PubMed Central before you submit again.',
  'missing-or-unsupported-licence':
    'We could not confirm a CC BY 4.0 licence. Check the licence for this version at the source.',
  'unclear-exclusions':
    'We could not confirm that the licence covers the entire PDF. Check the credit lines for excluded material.',
  'missing-attribution':
    'The source lacks author credits. Try again after the source adds attribution.',
  'missing-evidence':
    'The source lacks evidence for this PDF. Check that the source identifies the file and its licence.',
  'conflicting-identifiers':
    'The DOI and PMC ID point to different papers. Check both identifiers against the source before you submit again.',
  'lease-expired': 'The last attempt took too long. Try again later.',
  'import-failed': 'The import failed after several attempts. Try again later.',
}

function StatusLink({
  url,
  copy,
}: {
  url: string
  copy: (text: string) => Promise<void>
}) {
  const [state, setState] = useState<'ready' | 'copied' | 'failed'>('ready')
  return (
    <div className={css.copy}>
      <Button
        variant="secondary"
        onClick={() => {
          void copy(url).then(
            () => {
              setState('copied')
            },
            () => {
              setState('failed')
            },
          )
        }}
      >
        <Icon name="copy" /> Copy status link
      </Button>
      <Text variant="caption" role="status">
        {state === 'copied' && 'Status link copied.'}
        {state === 'failed' && (
          <>
            Select and copy this link. <Link href={url}>{url}</Link>
          </>
        )}
      </Text>
    </div>
  )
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
  ask,
  tracking,
  submission,
  receipt,
  paper,
  lastJob,
  initialRef,
  lookup,
  origin,
  copy,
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
  const known = lookup && 'data' in lookup ? lookup.data.papers[0] : undefined
  const pending = submission === 'pending'
  const failure =
    submission === 'question-failed' ? (
      <Feedback
        state="error"
        messages={{
          error:
            'Could not confirm your question. Check your connection and try again.',
        }}
      />
    ) : (
      (submission === 'failed' || submission === 'lookup-failed') && (
        <Feedback
          state="error"
          messages={{
            error:
              submission === 'lookup-failed'
                ? 'We could not check the library. We sent no import request. Check your connection and try again.'
                : 'We could not confirm the import. Check your connection and try again.',
          }}
        />
      )
    )
  function focusResult(node: HTMLElement | null) {
    if (!node || !reveal.current || submission !== 'idle') return
    reveal.current = false
    node.focus({ preventScroll: true })
    node.scrollIntoView({ block: 'nearest' })
  }
  if (lookup && !('data' in lookup))
    return (
      <div className={css.layout}>
        <Text variant="title">Check the library</Text>
        <Text>{initialRef}</Text>
        <LoadState
          subject="the library"
          onRetry={'retry' in lookup ? lookup.retry : undefined}
        />
        <Link href="/imports">Return to imports</Link>
      </div>
    )
  if (known && initialRef)
    return (
      <section
        className={css.layout}
        aria-label="Library match"
        tabIndex={-1}
        ref={focusResult}
      >
        <div className={css.success} role="status">
          <Icon name="check" /> Already in the library
        </div>
        <Text variant="title">{known.title}</Text>
        <AuthorList authors={known.authors} />
        <Text variant="caption">
          {[known.year, initialRef].filter(Boolean).join(' · ')}
        </Text>
        <Text>We found this paper without creating an import request.</Text>
        <div className={css.actions}>
          <Link className={css.open} href={'/papers/' + known.paperId}>
            <Icon name="read" /> Open paper
          </Link>
          <Link href="/imports">Import another paper</Link>
        </div>
        <div className={css.panel}>
          <ImportForm
            ask
            initialRef={initialRef}
            onSubmit={onSubmit}
            pending={pending}
            known
          />
          {submission === 'question-failed' && failure}
        </div>
        <div className={css.panel}>
          <Text>
            Check PubMed Central for a newer version of this paper. Anyone can
            see the reference and the import status.
          </Text>
          <Button
            variant="secondary"
            disabled={pending}
            onClick={() => {
              reveal.current = true
              onSubmit({ ref: initialRef }, 'revision')
            }}
          >
            Check for a new version
          </Button>
          {submission !== 'question-failed' && failure}
        </div>
      </section>
    )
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
          ref={current ? focusResult : undefined}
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
                  ? 'The last attempt failed. We will try again automatically. You do not need to submit this reference again.'
                  : 'We are checking whether we can add this paper to the library.'}
              </Text>
              <Text>
                This page updates automatically. You can leave this page. Save
                the status link to check the import later.
              </Text>
              <Link href="/imports">Import another paper</Link>
            </>
          ) : (
            <>
              <Text variant="title">
                {needsCorrection ? 'Paper not found' : 'Import on hold'}
              </Text>
              <Text variant="label">{current.ref}</Text>
              <Feedback
                state={needsCorrection ? 'error' : 'warning'}
                messages={{
                  error: reason ?? 'Check the reference and try again.',
                  warning:
                    reason ?? 'We could not verify this paper for the library.',
                }}
              />
              <Text>
                This request has stopped. It will not retry automatically.
              </Text>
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
                  <Link
                    href={'/imports?ref=' + encodeURIComponent(current.ref)}
                  >
                    Check this reference again
                  </Link>
                </div>
              )}
            </>
          )}
          {current && tracking && (
            <>
              <div className={css.copy}>
                <Button variant="secondary" onClick={tracking.onToggle}>
                  {tracking.following ? 'Unfollow import' : 'Follow import'}
                </Button>
                <Link href="/requests">My requests</Link>
              </div>
              {!tracking.stored && (
                <Feedback
                  state="warning"
                  messages={{
                    warning:
                      'This browser could not save your list. Copy the status link to keep it.',
                  }}
                />
              )}
            </>
          )}
          {current && origin && copy && (
            <StatusLink
              url={new URL('/imports?job=' + current.jobId, origin).href}
              copy={copy}
            />
          )}
        </section>
      )}
      {(!receipt || needsCorrection) && (
        <>
          {!receipt && <Text variant="title">Import a paper</Text>}
          <div className={css.panel}>
            <ImportForm
              ask={ask}
              key={current?.jobId}
              initialRef={current?.ref ?? initialRef}
              onSubmit={(proposal) => {
                reveal.current = true
                onSubmit(proposal)
              }}
              pending={pending}
            />
            {failure}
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
