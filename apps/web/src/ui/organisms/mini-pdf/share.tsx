import { useState } from 'react'
import { Button } from '../../atoms/button/index.tsx'
import { Icon } from '../../atoms/icon/index.tsx'
import { Link } from '../../atoms/link/index.tsx'
import { Text } from '../../atoms/text/index.tsx'
import { formatCitation, isLocalAddress } from '../../citation.ts'
import type { Paper } from '../../data.ts'
import { pageUrl, type ReaderLocation } from '../../reader.ts'
import css from './mini-pdf.module.css'

export type SavePassage = (
  paper: Paper,
  page: number,
  excerpt: [number, number],
  quotation: string,
) => boolean
type Props = {
  paper: Paper
  page: number
  excerpt?: ReaderLocation['excerpt']
  text: string
  onSave?: SavePassage | undefined
  canAsk: boolean
}

export function Share({ paper, page, excerpt, text, onSave, canAsk }: Props) {
  const [saved, setSaved] = useState<boolean>()
  const [message, setMessage] = useState<string>()
  const href = pageUrl({
    paperId: paper.paperId,
    version: paper.versionId,
    page,
    excerpt,
  })
  const doi = paper.identifiers.some(({ scheme }) => scheme === 'doi')
  const local = isLocalAddress()
  const citation = formatCitation(
    paper,
    page,
    excerpt && text.slice(...excerpt),
  )
  async function copy(kind: 'link' | 'citation') {
    try {
      await navigator.clipboard.writeText(
        kind === 'link' ? new URL(href, window.location.origin).href : citation,
      )
      setMessage(kind === 'link' ? 'Link copied.' : 'Citation copied.')
    } catch {
      setMessage(kind)
    }
  }
  return (
    <div className={css.share}>
      {(local || doi) && (
        <Text variant="caption">
          {local &&
            'This link works on this device only. Share the citation on other devices. '}
          {doi && 'The DOI may open another version.'}
        </Text>
      )}
      <div className={css.actions}>
        <Button
          variant="secondary"
          onClick={() => {
            void copy('link')
          }}
        >
          <Icon name="copy" size="small" /> Copy {excerpt ? 'passage' : 'page'}{' '}
          link
        </Button>
        <Button
          variant="secondary"
          onClick={() => {
            void copy('citation')
          }}
        >
          <Icon name="citation" size="small" /> Copy citation
        </Button>
        {excerpt && onSave && (
          <Button
            variant="secondary"
            onClick={() => {
              setSaved(onSave(paper, page, excerpt, text.slice(...excerpt)))
            }}
          >
            <Icon name="save" size="small" />
            Save passage
          </Button>
        )}
        {canAsk && (
          <Link href="#ask">Ask about this {excerpt ? 'passage' : 'page'}</Link>
        )}
        {saved === true && (
          <Text role="status" variant="caption">
            Saved in this tab.{' '}
            <Link href="/library#shortlist">Review shortlist</Link>
          </Text>
        )}
        {saved === false && (
          <Text role="status" variant="caption">
            Could not save in this tab. Copy the citation instead.
          </Text>
        )}
        <Text role="status" variant="caption">
          {message === 'link' ? (
            <>
              Copy <Link href={href}>this link</Link> from the browser.
            </>
          ) : message === 'citation' ? (
            <>
              Select and copy the citation.{' '}
              <Text variant="citation">{citation}</Text>
            </>
          ) : (
            message
          )}
        </Text>
      </div>
    </div>
  )
}
