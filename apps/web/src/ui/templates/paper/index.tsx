import type { getTaintingTree } from '@papersnitch/contracts'
import { useCallback, useState, type ComponentProps } from 'react'
import { Button } from '../../atoms/button/index.tsx'
import { Icon } from '../../atoms/icon/index.tsx'
import { Link } from '../../atoms/link/index.tsx'
import { Select } from '../../atoms/select/index.tsx'
import { Text } from '../../atoms/text/index.tsx'
import type { Paper, Result, Tag } from '../../data.ts'
import { AbstractBox } from '../../molecules/abstract-box/index.tsx'
import { Feedback } from '../../molecules/feedback/index.tsx'
import { Follow } from '../../molecules/follow/index.tsx'
import { Reactions } from '../../molecules/reactions/index.tsx'
import { MiniPdf } from '../../organisms/mini-pdf/index.tsx'
import {
  PaperRequests,
  type PaperRequestsProps,
} from '../../organisms/paper-requests/index.tsx'
import { PaperShelf } from '../../organisms/paper-shelf/index.tsx'
import { TaintingTree } from '../../organisms/tainting-tree/index.tsx'
import tabs from '../../tab-strip.module.css'
import css from './paper.module.css'
import { Research, type ResearchProps } from './research.tsx'

type Props = ResearchProps & {
  requests?: PaperRequestsProps | undefined
  onSave?: ComponentProps<typeof MiniPdf>['onSave']
  tainting?:
    Result<ReturnType<typeof getTaintingTree.response.parse>> | undefined
  paper: Paper
  tags: Tag[]
  previewUrl?: string | undefined
}

export function PaperView({
  location,
  paper,
  tainting,
  tags,
  previewUrl,
  requests,
  onSave,
  panel,
  titles,
  reactions,
  onRequestImport,
  onNavigate,
}: Props) {
  const { page = 1, excerpt } = location
  const { versions, paperId, versionId } = paper
  const current = versions.find((item) => item.versionId === versionId)
  const earlier = versions[0]?.versionId !== versionId
  const [showQuestions, setQuestions] = useState(false)
  const attachPaper = useCallback((node: HTMLDivElement | null) => {
    if (!node) return
    function openQuestion() {
      if (window.location.hash !== '#ask') return
      setQuestions(true)
      requestAnimationFrame(() => node?.querySelector('#ask')?.scrollIntoView())
    }
    openQuestion()
    window.addEventListener('hashchange', openQuestion)
    return () => {
      window.removeEventListener('hashchange', openQuestion)
    }
  }, [])
  function openResearch(links?: NonNullable<typeof location.links>) {
    setQuestions(false)
    onNavigate(
      {
        ...location,
        links,
        cursor: links === location.links ? location.cursor : undefined,
      },
      'research',
    )
  }
  function setPage(page: number) {
    onNavigate({ ...location, page, version: versionId, excerpt: undefined })
  }
  return (
    <div
      className={css.paper}
      ref={attachPaper}
      onClick={(event) => {
        if (
          event.target instanceof Element &&
          event.target.closest('a[href="#ask"]')
        )
          setQuestions(true)
      }}
    >
      <div className={css.details}>
        <PaperShelf
          location={location}
          key={versionId}
          paper={paper}
          tags={tags}
          onPage={(page, excerpt) => {
            onNavigate(
              { ...location, page, excerpt, version: versionId },
              'reader',
            )
          }}
          onClearMatch={
            excerpt
              ? () => {
                  setPage(page)
                }
              : undefined
          }
        />
        <div className={css.row}>
          <Link href="#reader" className={css.jump}>
            Read paper
          </Link>
          {tainting && <Link href="#tainting-tree">Tainting tree</Link>}
          <Follow target={{ kind: 'paper', paperId, title: paper.title }} />
          <Reactions items={reactions} id={paperId} />
        </div>
        <AbstractBox
          key={'abstract-' + versionId}
          abstract={paper.abstract}
          collapsible
        />
        <details className={css.source} key={'source-' + versionId}>
          <summary>Publication details</summary>
          {paper.published && <Text>Published {paper.published}</Text>}
          {paper.identifiers.map(({ scheme, value }) => (
            <Text key={scheme + value}>
              {scheme.toUpperCase()} ·{' '}
              {scheme === 'doi' ? (
                <Link href={'https://doi.org/' + value}>{value}</Link>
              ) : (
                value
              )}
            </Text>
          ))}
          <Text>
            <Link href={paper.pdfUrl} newTab>
              Source PDF
            </Link>
          </Text>
          <Text variant="caption" as="p">
            Version {versionId}
          </Text>
          <Text variant="caption" as="p">
            SHA-256 {current?.sha256}
          </Text>
        </details>
      </div>
      <section
        id="reader"
        tabIndex={-1}
        className={css.reader}
        aria-label="Paper reader"
      >
        <div className={css.row}>
          <Select
            label="Version"
            value={versionId}
            onChange={(event) => {
              onNavigate(
                {
                  ...location,
                  version: event.target.value,
                  page: 1,
                  excerpt: undefined,
                },
                'reader',
              )
            }}
          >
            {versions.map(({ versionId, published }, index) => (
              <option value={versionId} key={versionId}>
                {index === 0 ? 'Latest' : 'Earlier'} ·{' '}
                {published ? published + ' · ' : ''}
                {versionId.slice(0, 8)}
              </option>
            ))}
          </Select>
          <Link href="#research" className={css.jump}>
            {location.links
              ? 'Research links'
              : location.discussion
                ? 'Return to discussion'
                : 'View discussions'}
          </Link>
        </div>
        {earlier && (
          <Text variant="caption">
            <Icon name="info" size="small" /> Earlier version. Page numbers can
            differ in the latest version.
          </Text>
        )}
        {page > paper.pageCount ? (
          <div>
            <Feedback
              state="error"
              messages={{
                error: 'This version has no page ' + String(page) + '.',
              }}
            />
            <Button
              variant="secondary"
              onClick={() => {
                setPage(1)
              }}
            >
              Open page 1
            </Button>
          </div>
        ) : (
          <MiniPdf
            key={versionId}
            paper={paper}
            previewUrl={previewUrl}
            onSave={onSave}
            onSelection={requests?.onSelection}
            page={page}
            excerpt={excerpt}
            onPage={(page) => {
              setPage(page)
            }}
          />
        )}
      </section>
      <section
        id="research"
        tabIndex={-1}
        className={css.research}
        aria-label="Research"
      >
        <nav className={tabs.strip} aria-label="Paper research views">
          <Button
            variant="quiet"
            aria-current={
              !showQuestions && !location.links ? 'true' : undefined
            }
            onClick={() => {
              openResearch()
            }}
          >
            Discussions
          </Button>
          {requests && (
            <Button
              variant="quiet"
              aria-current={showQuestions ? 'true' : undefined}
              onClick={() => {
                setQuestions(true)
              }}
            >
              Questions
            </Button>
          )}
          <Button
            variant="quiet"
            aria-current={!showQuestions && location.links ? 'true' : undefined}
            onClick={() => {
              openResearch(location.links ?? 'outgoing')
            }}
          >
            Research links
          </Button>
        </nav>
        {!showQuestions && (
          <Research
            onRequestImport={onRequestImport}
            location={{ ...location, version: versionId }}
            panel={panel}
            titles={titles}
            reactions={reactions}
            onNavigate={onNavigate}
          />
        )}
        {requests && (
          <div hidden={!showQuestions}>
            <PaperRequests key={'ask-' + versionId} {...requests} />
          </div>
        )}
      </section>
      {tainting && (
        <div className={css.tainting}>
          <TaintingTree
            title={paper.title}
            paperId={paperId}
            result={tainting}
          />
        </div>
      )}
    </div>
  )
}
