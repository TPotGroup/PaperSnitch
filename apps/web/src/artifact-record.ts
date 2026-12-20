import type { Artifact, Reproduction } from './ui/data.ts'

export function matchesRecord(
  file: Reproduction['files'][number],
  findingId: string,
  result: Artifact,
  size: number,
  digest: string,
) {
  return (
    result.artifactId === file.artifactId &&
    result.findingId === findingId &&
    file.path === result.path &&
    size === file.bytes &&
    size === result.bytes &&
    digest === file.sha256 &&
    digest === result.sha256
  )
}
