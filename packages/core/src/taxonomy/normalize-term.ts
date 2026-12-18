import { caseFold } from 'unicode-case-folding'

export function normalizeTerm(label: string) {
  return caseFold(label.normalize('NFC').trim().replace(/\s+/gu, ' '))
}
