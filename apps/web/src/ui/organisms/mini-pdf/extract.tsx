import { useCallback, useState } from 'react'
import { Button } from '../../atoms/button/index.tsx'
import { Icon } from '../../atoms/icon/index.tsx'
import { Link } from '../../atoms/link/index.tsx'
import { Text } from '../../atoms/text/index.tsx'
import { Feedback } from '../../molecules/feedback/index.tsx'
import { pageUrl, type ReaderLocation } from '../../reader.ts'
import css from './mini-pdf.module.css'

type Props = Pick<
  ReaderLocation,
  'paperId' | 'version' | 'page' | 'excerpt'
> & { text: string; zoom: number }

export function Extract({
  paperId,
  version,
  page,
  excerpt,
  text,
  zoom,
}: Props) {
  const [selection, setSelection] = useState<ReaderLocation['excerpt']>()
  const [result, setResult] = useState<'' | 'copied' | 'manual'>('')
  const observe = useCallback((container: HTMLDivElement) => {
    function read() {
      const selected = window.getSelection()
      if (!selected?.rangeCount || selected.isCollapsed) return
      const range = selected.getRangeAt(0)
      if (!container.contains(range.commonAncestorContainer)) return
      const before = range.cloneRange()
      before.selectNodeContents(container)
      before.setEnd(range.startContainer, range.startOffset)
      const start = before.toString().length
      setSelection([start, start + range.toString().length])
      setResult('')
    }
    document.addEventListener('selectionchange', read)
    return () => {
      document.removeEventListener('selectionchange', read)
    }
  }, [])
  const href = pageUrl({
    paperId,
    version,
    page,
    excerpt: selection ?? excerpt,
  })
  async function copy() {
    try {
      await navigator.clipboard.writeText(
        new URL(href, window.location.origin).href,
      )
      setResult('copied')
    } catch {
      setResult('manual')
    }
  }
  const valid = excerpt && excerpt[1] <= text.length
  return (
    <div className={css.extract}>
      <Text variant="subheading" as="h2">
        Page extract
      </Text>
      {text ? (
        <>
          {excerpt && !valid && (
            <Feedback
              state="warning"
              messages={{ warning: 'The selection is outside this page.' }}
            />
          )}
          <div ref={observe}>
            <Text
              variant="reading"
              className={css.text}
              style={{
                fontSize:
                  'calc(var(--reading-size) * ' + String(zoom / 100) + ')',
              }}
            >
              {valid ? (
                <>
                  {text.slice(0, excerpt[0])}
                  <Text variant="highlight">{text.slice(...excerpt)}</Text>
                  {text.slice(excerpt[1])}
                </>
              ) : (
                text
              )}
            </Text>
          </div>
          <Text variant="caption">Select text to link to a passage.</Text>
          <div className={css.actions}>
            <Button
              variant="secondary"
              onClick={() => {
                void copy()
              }}
            >
              <Icon name="copy" size="small" /> Copy{' '}
              {selection || valid ? 'passage' : 'page'} link
            </Button>
            {selection && (
              <Button
                variant="quiet"
                onClick={() => {
                  setSelection(undefined)
                  setResult('')
                  window.getSelection()?.removeAllRanges()
                }}
              >
                Clear selection
              </Button>
            )}
            <Text role="status" variant="caption">
              {result === 'copied' ? (
                'Link copied.'
              ) : result === 'manual' ? (
                <>
                  Copy <Link href={href}>this link</Link> from the browser.
                </>
              ) : null}
            </Text>
          </div>
        </>
      ) : (
        <Feedback
          state="warning"
          messages={{ warning: 'No text is available for this page.' }}
        />
      )}
    </div>
  )
}
