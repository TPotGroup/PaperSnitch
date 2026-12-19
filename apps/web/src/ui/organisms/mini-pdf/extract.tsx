import { useCallback, type ReactNode } from 'react'
import { Button } from '../../atoms/button/index.tsx'
import { Text } from '../../atoms/text/index.tsx'
import { Feedback } from '../../molecules/feedback/index.tsx'
import type { ReaderLocation } from '../../reader.ts'
import css from './mini-pdf.module.css'

type Props = {
  share: ReactNode
  selection: ReaderLocation['excerpt']
  onSelect: (range: ReaderLocation['excerpt']) => void
  excerpt: ReaderLocation['excerpt']
  text: string
  zoom: number
}

export function Extract({
  share,
  selection,
  onSelect,
  excerpt,
  text,
  zoom,
}: Props) {
  const observe = useCallback(
    (container: HTMLDivElement) => {
      function read() {
        const selected = window.getSelection()
        if (!selected?.rangeCount || selected.isCollapsed) return
        const range = selected.getRangeAt(0)
        if (!container.contains(range.commonAncestorContainer)) return
        const before = range.cloneRange()
        before.selectNodeContents(container)
        before.setEnd(range.startContainer, range.startOffset)
        const start = before.toString().length
        onSelect([start, start + range.toString().length])
      }
      document.addEventListener('selectionchange', read)
      return () => {
        document.removeEventListener('selectionchange', read)
      }
    },
    [onSelect],
  )
  const valid = excerpt && excerpt[1] <= text.length ? excerpt : undefined
  return (
    <div className={css.extract}>
      <Text variant="subheading" as="h2">
        Page extract
      </Text>
      {share}
      {selection && (
        <Text variant="caption">
          Selected passage · “{text.slice(...selection)}”
        </Text>
      )}
      {selection && (
        <Button
          variant="quiet"
          onClick={() => {
            onSelect(undefined)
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
          <div ref={observe} className={css.source}>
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
