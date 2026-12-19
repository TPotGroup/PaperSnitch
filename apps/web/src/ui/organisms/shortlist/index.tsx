import { useState, type Ref } from 'react'
import { Button } from '../../atoms/button/index.tsx'
import { Icon } from '../../atoms/icon/index.tsx'
import { Link } from '../../atoms/link/index.tsx'
import { Text } from '../../atoms/text/index.tsx'
import type { Result } from '../../data.ts'
import { LoadState } from '../../molecules/load-state/index.tsx'
import css from './shortlist.module.css'

type Entry = {
  id: string
  title: string
  href?: string | undefined
  page?: number | undefined
  citation: Result<string>
  context: string
}

type Props = {
  ref?: Ref<HTMLDetailsElement>
  entries: Entry[]
  onRemove: (id: string) => void
  onCopy: (text: string) => Promise<void>
  onDownload: (text: string) => void
  stored: boolean
  expanded?: boolean | undefined
}

export function Shortlist({
  ref,
  entries,
  onRemove,
  onCopy,
  onDownload,
  stored,
  expanded,
}: Props) {
  const [approved, setApproved] = useState<string>()
  const selection = JSON.stringify(
    entries.map(({ id, context }) => [id, context]),
  )
  const include = approved === selection
  const [feedback, show] = useState<{ text: string; message: string }>()
  if (!entries.length) return null

  const preview = entries.map(({ citation, context }) =>
    'data' in citation
      ? citation.data + (include ? '\n' + context : '')
      : undefined,
  )
  const ready = preview.every(Boolean)
  const text = preview.join('\n\n')
  return (
    <details id="shortlist" open={expanded} ref={ref} className={css.panel}>
      <summary>
        <Icon name="save" /> Review shortlist ({entries.length})
      </summary>
      <div className={css.preview}>
        <Text variant="caption">
          {stored
            ? 'This shortlist stays in this tab.'
            : 'Storage is blocked. Copy your shortlist before you leave this page.'}{' '}
          Only the text below goes into the export.
        </Text>
        <label className={css.options}>
          <input
            type="checkbox"
            checked={include}
            onChange={(event) => {
              setApproved(event.target.checked ? selection : undefined)
              show(undefined)
            }}
          />
          <Text variant="label">
            Include search terms and filters for each paper
          </Text>
        </label>
        <div className={css.entries}>
          {entries.map(({ id, title, citation, href, page }, index) => (
            <div key={id} className={css.entry}>
              {'data' in citation ? (
                <Text>{preview[index]}</Text>
              ) : (
                <LoadState
                  subject={'the citation for ' + title}
                  onRetry={'retry' in citation ? citation.retry : undefined}
                />
              )}
              {href && (
                <Link href={href}>
                  {page ? 'Open passage · page ' + String(page) : 'Open paper'}
                </Link>
              )}
              <Button
                variant="quiet"
                aria-label={'Remove ' + title}
                onClick={() => {
                  onRemove(id)
                  setApproved(undefined)
                  show(undefined)
                }}
              >
                <Icon name="clear" /> Remove
              </Button>
            </div>
          ))}
        </div>
        <div className={css.options}>
          <Button
            disabled={!ready}
            onClick={() => {
              void onCopy(text).then(
                () => {
                  show({ text, message: 'Shortlist copied.' })
                },
                () => {
                  show({
                    text,
                    message:
                      'Could not copy. Download the text or select it above.',
                  })
                },
              )
            }}
          >
            <Icon name="copy" /> Copy shortlist
          </Button>
          <Button
            variant="secondary"
            disabled={!ready}
            onClick={() => {
              onDownload(text)
            }}
          >
            <Icon name="download" /> Download text
          </Button>
          <Text role="status" variant="caption">
            {feedback?.text === text && feedback.message}
          </Text>
        </div>
      </div>
    </details>
  )
}
