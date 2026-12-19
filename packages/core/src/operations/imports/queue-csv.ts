import { reference, type ImportReceipt } from '@papersnitch/contracts'
import { importOne, type SubmitImport } from './propose-paper.ts'

export function csvReferences(source: string) {
  const [header, ...rows] = source
    .replace(/^\uFEFF/, '')
    .replace(/\r?\n$/, '')
    .split(/\r?\n/)
  if (header !== 'ref' && header !== '"ref"')
    throw Error('Expected one CSV column named ref')
  if (!rows.length || rows.length > 500)
    throw Error('Expected 1 to 500 data rows')
  return rows.map((row) => {
    if (!row.includes('"')) return row
    if (!/^"([^"]|"")*"$/.test(row))
      throw Error('Use one quoted or unquoted reference per line')
    return row.slice(1, -1).replaceAll('""', '"')
  })
}

export async function queueCsvRow(
  input: string,
  prior:
    { ref: string | null; state: ImportReceipt['state'] | null } | undefined,
  submit: SubmitImport,
) {
  const ref = reference.safeParse(input).data
  if (prior?.state && prior.state !== 'held' && prior.state !== 'rejected') {
    if (prior.ref !== ref)
      throw Error('Cannot change an active or completed row')
    return
  }
  if (!ref) {
    if (prior?.ref) throw Error('Invalid replacement reference')
    return
  }
  return importOne({ ref }, 'csv', submit)
}
