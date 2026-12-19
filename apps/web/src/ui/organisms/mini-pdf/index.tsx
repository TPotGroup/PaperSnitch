import { useCallback, useState } from 'react'
import { Button } from '../../atoms/button/index.tsx'
import { Icon } from '../../atoms/icon/index.tsx'
import { Link } from '../../atoms/link/index.tsx'
import { Select } from '../../atoms/select/index.tsx'
import { Text } from '../../atoms/text/index.tsx'
import type { Paper } from '../../data.ts'
import { Feedback } from '../../molecules/feedback/index.tsx'
import type { ReaderLocation } from '../../reader.ts'
import { Extract } from './extract.tsx'
import css from './mini-pdf.module.css'
import { Pdf } from './pdf.tsx'
import { Share } from './share.tsx'

type Props = {
  paper: Paper
  previewUrl?: string | undefined
  page: number
  excerpt?: ReaderLocation['excerpt']
  onPage: (page: number) => void
}

export function MiniPdf({ paper, previewUrl, page, excerpt, onPage }: Props) {
  const [zoom, setZoom] = useState(100)
  const [showText, setText] = useState(!!excerpt)
  const highlight = excerpt && [page, ...excerpt].join('-')
  const [previous, setPrevious] = useState(highlight)
  if (highlight !== previous) {
    setPrevious(highlight)
    if (highlight) setText(true)
  }
  const [failed, setFailed] = useState(false)
  const onError = useCallback(() => {
    setFailed(true)
  }, [])
  const text = paper.pages.find((p) => p.page === page)?.text ?? ''
  const pdf = previewUrl && !failed && !showText
  return (
    <div className={css.preview} role="group" aria-label="Document preview">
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
            iconOnly
            aria-label="Zoom out"
            disabled={zoom === 100}
            onClick={() => {
              setZoom(zoom - 25)
            }}
          >
            <Icon name="zoomOut" />
          </Button>
          <Text variant="label" role="status">
            {zoom}%
          </Text>
          <Button
            variant="quiet"
            iconOnly
            aria-label="Zoom in"
            disabled={zoom === 250}
            onClick={() => {
              setZoom(zoom + 25)
            }}
          >
            <Icon name="zoomIn" />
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
          <Share key={page} paper={paper} page={page} />
          <Pdf
            url={previewUrl}
            page={page}
            zoom={zoom}
            label={text || paper.title}
            onError={onError}
          />
        </>
      ) : (
        <Extract
          key={highlight ?? page}
          text={text}
          paper={paper}
          page={page}
          excerpt={excerpt}
          zoom={zoom}
        />
      )}
      <div className={css.licence}>
        <Text variant="caption">
          {paper.attribution} · <Link href={paper.licenceUrl}>CC BY 4.0</Link>{' '}
          {paper.notices.join(' ')}
        </Text>
        {previewUrl && (
          <Text variant="caption">
            <Link href={previewUrl} newTab>
              Open PDF
            </Link>
          </Text>
        )}
      </div>
    </div>
  )
}
