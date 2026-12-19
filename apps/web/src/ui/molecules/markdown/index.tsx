import 'katex/dist/katex.min.css'
import { useId, useMemo, type ComponentProps } from 'react'
import ReactMarkdown, { type ExtraProps } from 'react-markdown'
import rehypeKatex from 'rehype-katex'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import { CodeBlock } from '../../atoms/code-block/index.tsx'
import { Link } from '../../atoms/link/index.tsx'
import styles from './markdown.module.css'

function renderCodeFence(
  id: string,
  { node, children, ...props }: ComponentProps<'pre'> & ExtraProps,
) {
  const code = node?.children[0]
  if (
    code?.type !== 'element' ||
    code.tagName !== 'code' ||
    node?.children.length !== 1
  ) {
    return <pre {...props}>{children}</pre>
  }

  const [source] = code.children
  if (source && (source.type !== 'text' || code.children.length !== 1)) {
    return <pre {...props}>{children}</pre>
  }
  const classes = code.properties.className
  const language = Array.isArray(classes)
    ? classes.find(
        (name) => typeof name === 'string' && name.startsWith('language-'),
      )
    : undefined

  return (
    <CodeBlock
      id={`${id}-code-${String(node.position?.start.line)}`}
      source={source?.value.replace(/\n$/, '') ?? ''}
      language={
        typeof language === 'string'
          ? language.slice('language-'.length)
          : undefined
      }
    />
  )
}

export function Markdown({ source, id }: { source: string; id?: string }) {
  const fallbackId = useId()
  const prefix = id ?? `markdown-${fallbackId}`
  const codeFence = useMemo(
    () => (props: ComponentProps<'pre'> & ExtraProps) =>
      renderCodeFence(prefix, props),
    [prefix],
  )
  return (
    <div className={styles.prose}>
      <ReactMarkdown
        skipHtml
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[
          [
            rehypeKatex,
            {
              trust: false,
              maxSize: 10,
              maxExpand: 500,
              errorColor: 'var(--error)',
            },
          ],
        ]}
        components={{
          pre: codeFence,
          img: ({ alt }) => alt || null,
          a: ({ href, children }) =>
            href?.startsWith('https://') ? (
              <Link href={href} rel="noreferrer nofollow ugc">
                {children}
              </Link>
            ) : (
              children
            ),
        }}
      >
        {source}
      </ReactMarkdown>
    </div>
  )
}
