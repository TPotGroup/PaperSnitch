import { checkDocument } from '../../packages/core/src/papers/check-document.ts'

let original!: boolean
let allMaterial!: boolean
let credit!: boolean
let evidence!: boolean
let licence!:
  | 'https://creativecommons.org/licenses/by/4.0/'
  | 'http://creativecommons.org/licenses/by/4.0'
  | 'https://creativecommons.org/licenses/by-nc/4.0/'
  | ''
export function eligibility() {
  const result = checkDocument({
    journalOriginal: original,
    includesAllMaterial: allMaterial,
    attribution: credit ? 'author' : '',
    evidenceUrl: evidence ? 'url' : '',
    licence,
    url: 'pdf',
    expectedMd5: 'hash',
    version: 'PMC1.1',
    notices: [],
  })
  return (
    (typeof result !== 'string') ===
    (original &&
      allMaterial &&
      credit &&
      evidence &&
      (licence === 'https://creativecommons.org/licenses/by/4.0/' ||
        licence === 'http://creativecommons.org/licenses/by/4.0'))
  )
}
