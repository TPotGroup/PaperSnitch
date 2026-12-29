import { useCallback, useRef, useState } from 'react'
import { Button } from '../../atoms/button/index.tsx'
import { Icon } from '../../atoms/icon/index.tsx'
import { Link } from '../../atoms/link/index.tsx'
import { Select } from '../../atoms/select/index.tsx'
import { Text } from '../../atoms/text/index.tsx'
import type { Paper } from '../../data.ts'
import { AuthorList } from '../../molecules/author-list/index.tsx'
import { Feedback } from '../../molecules/feedback/index.tsx'
import { Pdf } from '../../molecules/pdf/index.tsx'
import type { ReaderLocation } from '../../reader.ts'
import { Extract } from './extract.tsx'
import css from './mini-pdf.module.css'
import { Share, type SavePassage } from './share.tsx'

type Props = {
  onSave?: SavePassage | undefined
  onSelection?: ((range: ReaderLocation['excerpt']) => void) | undefined
  paper: Paper
  previewUrl?: string | undefined
  page: number
  excerpt?: ReaderLocation['excerpt']
  onPage: (page: number) => void
}

export function MiniPdf({
  paper,
  previewUrl,
  page,
  excerpt,
  onPage,
  onSave,
  onSelection,
}: Props) {
  const preview = useRef<HTMLDivElement>(null)
  const [fullscreen, setFullscreen] = useState(false)
  const [fullscreenFailed, setFullscreenFailed] = useState(false)
  const attachPreview = useCallback((node: HTMLDivElement | null) => {
    if (!node) return
    preview.current = node
    const sync = () => {
      setFullscreen(document.fullscreenElement === node)
    }
    document.addEventListener('fullscreenchange', sync)
    return () => {
      document.removeEventListener('fullscreenchange', sync)
      preview.current = null
    }
  }, [])
  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement === preview.current)
        await document.exitFullscreen()
      else await preview.current?.requestFullscreen()
      setFullscreenFailed(false)
    } catch {
      setFullscreenFailed(true)
    }
  }
  const [showText, setText] = useState(!!excerpt)
  const highlight = excerpt && [page, ...excerpt].join('-')
  const key = highlight ?? page
  const [selection, setSelection] = useState<ReaderLocation['excerpt']>()
  const [previous, setPrevious] = useState(key)
  if (key !== previous) {
    setPrevious(key)
    setSelection(undefined)
    if (highlight) setText(true)
  }
  const [failed, setFailed] = useState(false)
  const onError = useCallback(() => {
    setFailed(true)
  }, [])
  const text = paper.pages.find((p) => p.page === page)?.text ?? ''
  const valid = excerpt && excerpt[1] <= text.length ? excerpt : undefined
  const passage = selection ?? valid
  const share = (
    <Share
      key={[page, ...(passage ?? [])].join('-')}
      paper={paper}
      page={page}
      text={text}
      excerpt={passage}
      onSave={onSave}
      canAsk={!!onSelection}
    />
  )
  const select = useCallback(
    (range: ReaderLocation['excerpt']) => {
      setSelection(range)
      onSelection?.(range)
    },
    [onSelection],
  )
  const pdf = previewUrl && !failed && !showText
  return (
    <div
      ref={attachPreview}
      className={css.preview}
      role="group"
      aria-label="Document preview"
      onClick={(event) => {
        if (
          fullscreen &&
          event.target instanceof Element &&
          event.target.closest('a[href="#ask"]')
        )
          void document.exitFullscreen().catch(() => {
            setFullscreenFailed(true)
          })
      }}
    >
      <div className={css.controls}>
        <div className={css.actions}>
          <Button
            variant="secondary"
            iconOnly
            aria-label="Previous page"
            disabled={page === 1}
            onClick={() => {
              onPage(page - 1)
            }}
          >
            <Icon name="previous" />
          </Button>
          <Select
            label="Page"
            value={page}
            onChange={(e) => {
              onPage(Number(e.currentTarget.value))
            }}
          >
            {Array.from({ length: paper.pageCount }, (_, i) => (
              <option key={i}>{i + 1}</option>
            ))}
          </Select>
          <Text variant="label">of {paper.pageCount}</Text>
          <Button
            variant="secondary"
            iconOnly
            aria-label="Next page"
            disabled={page === paper.pageCount}
            onClick={() => {
              onPage(page + 1)
            }}
          >
            <Icon name="next" />
          </Button>
        </div>
        <div className={css.actions}>
          <Button
            variant="quiet"
            className={css.toggle}
            onClick={() => void toggleFullscreen()}
          >
            {fullscreen ? 'Exit fullscreen' : 'Fullscreen'}
          </Button>
          {previewUrl && !failed && (
            <Button
              variant="quiet"
              className={css.toggle}
              onClick={() => {
                setText(!showText)
              }}
            >
              {showText ? 'Show PDF' : 'Show text'}
            </Button>
          )}
        </div>
      </div>
      {fullscreenFailed && (
        <Text role="status">Fullscreen is unavailable in this browser.</Text>
      )}
      {failed && (
        <div className={css.actions}>
          <Feedback
            state="error"
            messages={{ error: 'Could not display the PDF.' }}
          />
          <Button
            variant="secondary"
            onClick={() => {
              setFailed(false)
            }}
          >
            Retry PDF
          </Button>
        </div>
      )}
      {pdf ? (
        <>
          {share}
          {passage && (
            <Text variant="caption">
              Selected on page {page} · “{text.slice(...passage)}”
            </Text>
          )}
          <Pdf
            url={previewUrl}
            page={page}
            zoom={100}
            label={text || paper.title}
            onError={onError}
          />
        </>
      ) : (
        <Extract
          key={key}
          text={text}
          selection={selection}
          onSelect={select}
          share={share}
          excerpt={excerpt}
          zoom={100}
        />
      )}
      <div className={css.licence}>
        <div>
          <AuthorList
            authors={paper.authors}
            authorOrcids={paper.authorOrcids}
          />
          <Text variant="caption">
            {paper.title} ·{' '}
            <Link href={paper.pdfUrl} newTab>
              Publication source
            </Link>
            {' · '}
            <Link href={paper.licenceUrl}>CC BY 4.0</Link>{' '}
            {paper.notices
              .join(' ')
              .replace(
                /\s*\(https?:\/\/creativecommons\.org\/licenses\/by\/4\.0\/?\)/gi,
                '',
              )}
          </Text>
        </div>
        {previewUrl && (
          <Text variant="caption">
            <Link href={previewUrl + '#page=' + String(page)} newTab>
              Open PDF
            </Link>
          </Text>
        )}
      </div>
    </div>
  )
}
