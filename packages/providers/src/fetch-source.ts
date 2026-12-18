export const archive = 'https://pmc-oa-opendata.s3.amazonaws.com'
const origins = new Set([
  archive,
  'https://pmc.ncbi.nlm.nih.gov',
  'https://api.crossref.org',
])

export async function fetchSource(url: URL) {
  if (!origins.has(url.origin)) throw Error('Unapproved provider')
  const response = await fetch(url, {
    redirect: 'error',
    signal: AbortSignal.timeout(30000),
  })
  if (response.status === 404 || response.status === 410) return
  if (!response.ok)
    throw Error('Provider request failed: ' + String(response.status), {
      cause: response.status,
    })
  return response
}
