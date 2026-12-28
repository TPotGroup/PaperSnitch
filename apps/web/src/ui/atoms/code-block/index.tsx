import { common, createLowlight } from 'lowlight'
import {
  Fragment,
  useId,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react'
import { Icon } from '../icon/index.tsx'
import { InstantTooltip } from '../instant-tooltip/index.tsx'
import { Link } from '../link/index.tsx'
import { Text } from '../text/index.tsx'
import styles from './code-block.module.css'

const highlighter = createLowlight(common)
type HighlightNode = ReturnType<
  typeof highlighter.highlight
>['children'][number]

const languageLabels = new Map([
  ['js', 'JavaScript'],
  ['javascript', 'JavaScript'],
  ['jsx', 'JSX'],
  ['ts', 'TypeScript'],
  ['typescript', 'TypeScript'],
  ['py', 'Python'],
  ['python', 'Python'],
  ['csharp', 'C#'],
  ['cpp', 'C++'],
  ['bash', 'Bash'],
  ['rust', 'Rust'],
  ['go', 'Go'],
  ['java', 'Java'],
  ['plaintext', 'Plain text'],
  ['text', 'Plain text'],
  ['txt', 'Plain text'],
  ...['css', 'html', 'json', 'sql', 'xml', 'yaml'].map(
    (name): [string, string] => [name, name.toUpperCase()],
  ),
])

function tokenLines(nodes: HighlightNode[]): ReactNode[][] {
  let line: ReactNode[] = []
  const lines = [line]
  for (const [index, node] of nodes.entries()) {
    if (node.type !== 'text' && node.type !== 'element') continue
    const classes =
      node.type === 'element' ? node.properties.className : undefined
    const parts =
      node.type === 'text' ? node.value.split('\n') : tokenLines(node.children)
    for (const [offset, part] of parts.entries()) {
      if (offset > 0) {
        line = []
        lines.push(line)
      }
      line.push(
        node.type === 'text' ? (
          part
        ) : (
          <span
            key={index}
            className={Array.isArray(classes) ? classes.join(' ') : undefined}
          >
            {part}
          </span>
        ),
      )
    }
  }
  return lines
}

function subscribeToHash(onChange: () => void) {
  window.addEventListener('hashchange', onChange)
  return () => {
    window.removeEventListener('hashchange', onChange)
  }
}

function getHash() {
  return window.location.hash
}

function getServerHash() {
  return ''
}

export function CodeBlock({
  source,
  language,
  id,
  lineNumbers = true,
}: {
  source: string
  language?: string | undefined
  id?: string | undefined
  lineNumbers?: boolean
}) {
  const fallbackId = useId()
  const blockId = id ?? `code-${fallbackId}`
  const prefix = `#${encodeURIComponent(blockId)}-L`
  const grammar = language?.trim().toLowerCase()
  const normalized = source.replace(/\r\n?/g, '\n')
  const lines = !lineNumbers
    ? []
    : grammar && highlighter.registered(grammar)
      ? tokenLines(highlighter.highlight(grammar, normalized).children)
      : normalized.split('\n')
  const label = grammar
    ? (languageLabels.get(grammar) ?? language?.trim())
    : 'Plain text'
  const hash = useSyncExternalStore(subscribeToHash, getHash, getServerHash)
  const match = hash.startsWith(prefix)
    ? /^(\d+)(?:-L(\d+))?$/.exec(hash.slice(prefix.length))
    : null
  const first = Number(match?.[1] ?? 0)
  const last = Number(match?.[2] ?? first)
  const selection =
    first >= 1 && last >= first && last <= lines.length
      ? { first, last }
      : undefined
  const [copyStatus, setCopyStatus] = useState({
    hash: '',
    message: '',
    target: '',
  })
  const status = copyStatus.hash === hash ? copyStatus : undefined

  const inSelection = (line: number) =>
    selection && line >= selection.first && line <= selection.last

  async function copy(
    text: string,
    target: string,
    success: string,
    failure: string,
  ) {
    try {
      await navigator.clipboard.writeText(text)
      setCopyStatus({ hash, target, message: success })
    } catch {
      setCopyStatus({ hash, target, message: failure })
    }
  }

  return (
    <figure className={styles.block}>
      <figcaption className={styles.header}>
        <Text variant="label" className={styles.language}>
          {label}
        </Text>
        <div className={styles.actions}>
          {selection && (
            <>
              <Text variant="caption" className={styles.lines}>
                {selection.first === selection.last
                  ? `Line ${String(selection.first)}`
                  : `Lines ${String(selection.first)}–${String(selection.last)}`}
              </Text>
              <InstantTooltip
                label="Copy line link"
                message={
                  status?.target === 'link' ? status.message : 'Copy line link'
                }
                className={styles.copy}
                onActivate={() => {
                  void copy(
                    window.location.href,
                    'link',
                    'Link copied',
                    'Copy the link from the address bar',
                  )
                }}
              >
                <Icon name="link" />
              </InstantTooltip>
            </>
          )}
          <InstantTooltip
            label="Copy code"
            message={status?.target === 'code' ? status.message : 'Copy code'}
            className={styles.copy}
            onActivate={() => {
              void copy(
                source,
                'code',
                'Code copied',
                'Could not copy. Select the code and copy it manually.',
              )
            }}
          >
            <Icon name={status?.message === 'Code copied' ? 'check' : 'copy'} />
          </InstantTooltip>
        </div>
      </figcaption>
      <div className={styles.listing} data-numbered={lineNumbers}>
        {lineNumbers && (
          <div className={styles.gutter}>
            {lines.map((_, index) => {
              const line = index + 1
              return (
                <Link
                  key={line}
                  ref={
                    line === selection?.first
                      ? (element) => {
                          element?.scrollIntoView({ block: 'nearest' })
                        }
                      : undefined
                  }
                  id={`${blockId}-L${String(line)}`}
                  href={`${prefix}${String(line)}`}
                  className={styles.number}
                  data-selected={inSelection(line)}
                  aria-label={`Line ${String(line)}`}
                  onClick={(event) => {
                    if (event.metaKey || event.ctrlKey || event.altKey) return
                    event.preventDefault()
                    const anchor = event.shiftKey
                      ? (selection?.first ?? line)
                      : line
                    const first = Math.min(anchor, line)
                    const last = Math.max(anchor, line)
                    window.location.hash =
                      first === last
                        ? `${prefix}${String(first)}`
                        : `${prefix}${String(first)}-L${String(last)}`
                  }}
                >
                  {line}
                </Link>
              )
            })}
          </div>
        )}
        <pre className={styles.source}>
          <Text variant="code" className={styles.code}>
            {lineNumbers
              ? lines.map((line, index) => (
                  <Fragment key={index}>
                    {index > 0 && '\n'}
                    <span
                      className={styles.line}
                      data-selected={inSelection(index + 1)}
                    >
                      {line}
                    </span>
                  </Fragment>
                ))
              : normalized}
          </Text>
        </pre>
      </div>
      <span className={styles.status} role="status">
        {status?.message}
      </span>
    </figure>
  )
}
