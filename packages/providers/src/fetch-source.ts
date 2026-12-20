import { limitSource } from '@papersnitch/core'

export const archive = 'https://pmc-oa-opendata.s3.amazonaws.com'
const origins = new Set([
  archive,
  'https://pmc.ncbi.nlm.nih.gov',
  'https://api.crossref.org',
  'https://www.ebi.ac.uk',
])

export class ProviderDelay extends Error {
  readonly seconds: number

  constructor(response: Response) {
    super('Provider requests paused', { cause: response.status })
    const retry = response.headers.get('retry-after') ?? ''
    const seconds = /^\d+$/.test(retry)
      ? Number(retry)
      : Math.ceil((Date.parse(retry) - Date.now()) / 1000)
    this.seconds =
      Number.isSafeInteger(seconds) && seconds > 0
        ? Math.min(seconds, 86400)
        : 60
  }
}

export async function fetchSource(url: URL) {
  if (!origins.has(url.origin)) throw Error('Unapproved provider')
  const response = await fetch(url, {
    redirect: 'error',
    signal: AbortSignal.timeout(30000),
  })
  if (response.status === 404 || response.status === 410) return
  if (
    response.status === 429 ||
    (response.status === 503 && response.headers.has('retry-after'))
  )
    throw new ProviderDelay(response)
  if (!response.ok)
    throw Error('Provider request failed: ' + String(response.status), {
      cause: response.status,
    })
  const body = limitSource(
    response.body,
    Number(response.headers.get('content-length')),
    16 * 1024 * 1024,
  )
  return new Response(body)
}
