import { reference } from '@papersnitch/contracts'
import { useState } from 'react'
import { Button } from '../../atoms/button/index.tsx'
import { Icon } from '../../atoms/icon/index.tsx'
import { Link as Anchor } from '../../atoms/link/index.tsx'
import { Text } from '../../atoms/text/index.tsx'
import type { Link } from '../../data.ts'
import type { Relationships } from '../../reader.ts'
import css from './research-links.module.css'

type Citation = Extract<Link, { kind: 'citation' }>
type Props = {
  onRequestImport?: ((ref: string) => Promise<unknown>) | undefined
  relationships: Relationships
  incoming: boolean
  titles: Record<string, string>
  reason: (id: string) => string | undefined
  follow: (row: string, id: string, version?: string) => void
}

function sourceRecord(record: Citation) {
  return (
    <div key={record.id} className={css.record}>
      <Text>
        {record.referenceNumber && '[' + record.referenceNumber + '] '}
        {record.entry}
      </Text>
      <Text variant="caption">
        {record.source} · {record.recordId} ·{' '}
        {record.citingVersion
          ? 'Citing version ' + record.citingVersion
          : 'Citing version unknown'}
      </Text>
      {record.citedIdentifier && (
        <Text variant="caption">
          Cited identifier · {record.citedIdentifier}
        </Text>
      )}
    </div>
  )
}

export function Citations({
  relationships: { links, groups },
  incoming,
  titles,
  reason,
  follow,
  onRequestImport,
}: Props) {
  const [pending, setPending] = useState<string>()
  const [failed, setFailed] = useState<string>()
  async function requestImport(ref: string) {
    if (!onRequestImport || pending) return
    setFailed(undefined)
    setPending(ref)
    try {
      await onRequestImport(ref)
    } catch {
      setFailed(ref)
    } finally {
      setPending(undefined)
    }
  }
  const citations = links.filter((item) => item.kind === 'citation')
  if (!citations.length)
    return <Text variant="caption">No citation records on this page.</Text>
  const records = Map.groupBy(citations, (entry) =>
    incoming ? entry.citingId : (entry.citedId ?? entry.id),
  )
  return Array.from(records, ([id, entries], index) => {
    const first = entries[0]
    if (!first) return null
    const ref = reference.safeParse(first.citedIdentifier).data
    const doi = ref?.startsWith('10.') ? ref : undefined
    const paper = groups?.papers.find((item) => item.paperId === id)
    const unavailable = reason(id)
    const versions = [
      ...new Set(
        entries.flatMap((entry) =>
          entry.citingVersion ? [entry.citingVersion] : [],
        ),
      ),
    ]
    const version = paper?.versionId ?? (incoming ? versions[0] : undefined)
    return (
      <article
        key={first.id}
        id={'reference-' + first.id}
        tabIndex={-1}
        className={css.entry}
      >
        <Text variant="caption">Result {(groups?.first ?? 1) + index}</Text>
        {!incoming && !first.citedId ? (
          <>
            <Text variant="label">
              {doi ? 'DOI known · No library match' : 'No usable DOI recorded'}
            </Text>
            {sourceRecord(first)}
            {doi && (
              <div className={css.referenceActions}>
                <Anchor href={'https://doi.org/' + encodeURI(doi)} newTab>
                  Open DOI
                </Anchor>
                {onRequestImport && (
                  <Button
                    variant="secondary"
                    disabled={!!pending}
                    onClick={() => void requestImport(doi)}
                  >
                    {pending === doi ? 'Requesting…' : 'Request import'}
                  </Button>
                )}
              </div>
            )}
            {doi && failed === doi && (
              <Text role="alert">Could not request the import. Try again.</Text>
            )}
          </>
        ) : (
          <>
            <Text variant="label">
              {paper?.title ??
                titles[id] ??
                (incoming ? first.recordId : first.entry)}
            </Text>
            {paper && (
              <Text variant="caption">
                {paper.authors.length > 2
                  ? (paper.authors[0] ?? '') + ' et al.'
                  : paper.authors.join(' and ')}
                {paper.year &&
                  (paper.authors.length ? ' · ' : '') + String(paper.year)}
              </Text>
            )}
            {version && (
              <Text variant="caption">
                {incoming && versions.length
                  ? 'Citing version'
                  : 'Library version'}{' '}
                {version.slice(0, 8)}
              </Text>
            )}
            <details>
              <summary>
                {entries.length} source{' '}
                {entries.length === 1 ? 'record' : 'records'} ·{' '}
                {[...new Set(entries.map((item) => item.source))].join(', ')}
              </summary>
              {entries.map(sourceRecord)}
              {incoming &&
                !unavailable &&
                versions
                  .filter((value) => value !== version)
                  .map((other) => (
                    <Button
                      key={other}
                      variant="quiet"
                      onClick={() => {
                        follow(first.id, id, other)
                      }}
                    >
                      Open citing version {other.slice(0, 8)}
                    </Button>
                  ))}
            </details>
            {unavailable ? (
              <Text variant="label">{unavailable}</Text>
            ) : (
              <Button
                variant="secondary"
                onClick={() => {
                  follow(first.id, id, version)
                }}
              >
                {incoming ? 'Open citing paper' : 'Open reference'}{' '}
                <Icon name="next" size="small" />
              </Button>
            )}
          </>
        )}
      </article>
    )
  })
}
