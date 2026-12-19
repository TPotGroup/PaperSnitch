import { useCallback, useState } from 'react'
import { Button } from '../../atoms/button/index.tsx'
import { Text } from '../../atoms/text/index.tsx'
import type { Paper } from '../../data.ts'
import { Feedback } from '../../molecules/feedback/index.tsx'
import type { ReaderLocation } from '../../reader.ts'
import css from './mini-pdf.module.css'
import { Share } from './share.tsx'

type Props = {
  paper: Paper
  page: number
  excerpt: ReaderLocation['excerpt']
  text: string
  zoom: number
}

export function Extract({ paper, page, excerpt, text, zoom }: Props) {
  const [selection, setSelection] = useState<ReaderLocation['excerpt']>()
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
    }
    document.addEventListener('selectionchange', read)
    return () => {
      document.removeEventListener('selectionchange', read)
    }
  }, [])
  const valid = excerpt && excerpt[1] <= text.length ? excerpt : undefined
  const passage = selection ?? valid
  return (
    <div className={css.extract}>
      <Text variant="subheading" as="h2">
        Page extract
      </Text>
      <Share
        key={passage?.join('-')}
        page={page}
        paper={paper}
        excerpt={passage}
        text={text}
      />
      {selection && (
        <Button
          variant="quiet"
          onClick={() => {
            setSelection(undefined)
            window.getSelection()?.removeAllRanges()
          }}
        >
          Clear selection
        </Button>
      )}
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
                  {text.slice(0, valid[0])}
                  <Text variant="highlight">{text.slice(...valid)}</Text>
                  {text.slice(valid[1])}
                </>
              ) : (
                text
              )}
            </Text>
          </div>
          <Text variant="caption">Select text to link to a passage.</Text>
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
