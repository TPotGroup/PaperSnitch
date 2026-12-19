import { fetchArtifact } from './api/artifacts/get-artifact.ts'
import type { Artifact, Reproduction } from './ui/data.ts'

export async function verifiedFile(
  file: Reproduction['files'][number],
  findingId: string,
  signal: AbortSignal,
): Promise<Artifact> {
  const result = await fetchArtifact(file.artifactId, signal)
  const data = new TextEncoder().encode(result.content)
  const hash = await crypto.subtle.digest('SHA-256', data)
  const digest = Array.from(new Uint8Array(hash), (n) =>
    n.toString(16).padStart(2, '0'),
  ).join('')
  if (
    result.artifactId !== file.artifactId ||
    result.findingId !== findingId ||
    file.path !== result.path ||
    data.length !== file.bytes ||
    digest !== file.sha256 ||
    digest !== result.sha256
  )
    throw Error('The file differs from its published record.')
  return result
}
export async function downloadBundle(
  files: Reproduction['files'],
  findingId: string,
) {
  const { zipSync } = await import('fflate')
  const controller = new AbortController()
  try {
    const entries: [string, Uint8Array][] = []
    for (let i = 0; i < files.length; i += 4) {
      const batch = await Promise.all(
        files
          .slice(i, i + 4)
          .map((f) => verifiedFile(f, findingId, controller.signal)),
      )
      for (const file of batch)
        entries.push([
          'reproduction/' + file.path,
          new TextEncoder().encode(file.content),
        ])
    }
    const content = zipSync(Object.fromEntries(entries))
    const url = URL.createObjectURL(
      new Blob([new Uint8Array(content)], { type: 'application/zip' }),
    )
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'papersnitch-' + findingId + '.zip'
    anchor.click()
    window.setTimeout(() => {
      URL.revokeObjectURL(url)
    }, 30000)
  } finally {
    controller.abort()
  }
}
