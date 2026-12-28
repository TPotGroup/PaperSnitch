import { useState } from 'react'
import { Button } from '../../atoms/button/index.tsx'
import { CodeBlock } from '../../atoms/code-block/index.tsx'
import { Link } from '../../atoms/link/index.tsx'
import { Text } from '../../atoms/text/index.tsx'
import type { Reproduction as Record } from '../../data.ts'
import css from './reproduction.module.css'

type File = Record['files'][number]
type Props = {
  entry: Record
  findingId: string
  onRead: (file: File, findingId: string) => Promise<string>
  onDownload: (files: File[], findingId: string) => Promise<void>
}
const labels = {
  reproduced: 'Published numbers reproduced',
  partial: 'Partial match',
  different: 'Different result',
  inconclusive: 'Inconclusive result',
}

export function Reproduction({ entry, findingId, onRead, onDownload }: Props) {
  const [reading, show] = useState<{
    file: File
    text?: string
    failed?: boolean
  }>()
  const [download, setDownload] = useState<
    'ready' | 'checking' | 'failed' | 'done'
  >('ready')
  return (
    <div className={css.body}>
      <Text variant="subheading">{labels[entry.outcome]}</Text>
      <Text>{entry.summary}</Text>
      {!!entry.estimates.length && (
        <div className={css.table}>
          <table>
            <thead>
              <tr>
                <th>Measure</th>
                <th>Reported</th>
                <th>Reanalysis</th>
              </tr>
            </thead>
            <tbody>
              {entry.estimates.map((row, i) => (
                <tr key={i}>
                  <th scope="row">{row.label}</th>
                  <td>{row.published}</td>
                  <td>
                    <Text variant="strong">{row.estimate}</Text>
                    {row.uncertainty && (
                      <Text as="p" variant="caption">
                        {row.uncertainty}
                      </Text>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Text>{entry.limitations}</Text>
      <details>
        <summary>Methods and data sources</summary>
        <Text>{entry.methods}</Text>
        <ul>
          {entry.datasets.map((d, i) => (
            <li key={i}>
              <Link href={d.url} newTab>
                {d.title}
              </Link>
            </li>
          ))}
        </ul>
      </details>
      {!!entry.files.length && (
        <details>
          <summary>Inspect files ({entry.files.length})</summary>
          <div className={css.files}>
            {entry.files.map((file) => (
              <Button
                key={file.artifactId}
                variant="quiet"
                aria-pressed={reading?.file === file}
                disabled={!!reading && !reading.text && !reading.failed}
                onClick={() => {
                  show({ file })
                  void onRead(file, findingId).then(
                    (text) => {
                      show({ file, text })
                    },
                    () => {
                      show({ file, failed: true })
                    },
                  )
                }}
              >
                {file.path}
              </Button>
            ))}
          </div>
          {reading && (
            <div aria-live="polite">
              <Text variant="label">
                {reading.file.path} · {reading.file.bytes} bytes
              </Text>
              {reading.failed ? (
                <Text role="alert">
                  Could not open and verify this file. Select it to retry.
                </Text>
              ) : reading.text ? (
                <>
                  <Text as="p" variant="caption">
                    SHA-256 · {reading.file.sha256}
                  </Text>
                  <CodeBlock source={reading.text} lineNumbers={false} />
                </>
              ) : (
                <Text>Reading file…</Text>
              )}
            </div>
          )}
        </details>
      )}
      <Text variant="label">How to repeat the analysis</Text>
      <Text className={css.instructions}>{entry.instructions}</Text>
      {!!entry.files.length && (
        <>
          <Text variant="caption">
            These files come from an agent. Review the code before you run it in
            an isolated environment.
          </Text>
          <div>
            <Button
              disabled={download === 'checking'}
              onClick={() => {
                setDownload('checking')
                void onDownload(entry.files, findingId).then(
                  () => {
                    setDownload('done')
                  },
                  () => {
                    setDownload('failed')
                  },
                )
              }}
            >
              {download === 'checking'
                ? 'Checking files…'
                : 'Download ZIP · ' + String(entry.files.length) + ' files'}
            </Button>
          </div>
          {download === 'failed' && (
            <Text role="alert">
              Could not verify the files. Check the connection and try again.
            </Text>
          )}
          {download === 'done' && (
            <Text role="status">File checks passed. Download started.</Text>
          )}
        </>
      )}
    </div>
  )
}
