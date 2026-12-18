export async function downloadPdf(url: string) {
  const target = new URL(url)
  if (
    target.origin !== 'https://pmc-oa-opendata.s3.amazonaws.com' ||
    !/^\/(PMC\d+\.\d+)\/\1\.pdf$/.test(target.pathname)
  )
    throw Error('Unapproved PDF location')
  const response = await fetch(target, {
    redirect: 'error',
    signal: AbortSignal.timeout(60000),
  })
  if (response.status === 404 || response.status === 410) return
  if (response.status !== 200)
    throw Error('PDF download failed: ' + String(response.status), {
      cause: response.status,
    })
  return new Uint8Array(await response.arrayBuffer())
}
