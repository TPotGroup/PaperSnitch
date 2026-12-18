export function objectChecksum(
  url: string,
  version: string,
  extension: 'xml' | 'pdf',
) {
  const [path, query] = url.split('?')
  if (
    path !==
    's3://pmc-oa-opendata/' + version + '/' + version + '.' + extension
  )
    return
  const checksums = new URLSearchParams(query).getAll('md5')
  const digest = checksums[0]
  if (checksums.length !== 1 || !digest || !/^[a-f0-9]{32}$/i.test(digest))
    return
  return digest.toLowerCase()
}
