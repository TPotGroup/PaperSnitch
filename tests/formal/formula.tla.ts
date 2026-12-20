import { abstractText } from '../../packages/providers/src/pmc/abstract-text.ts'

let kind!: 'inline-formula' | 'disp-formula'
let alt!: boolean
let tex!: boolean
export function fallback() {
  const children = []
  if (tex)
    children.push({
      attributes: {},
      children: [],
      name: 'tex-math',
      text: '$x$',
    })
  if (alt)
    children.push({
      attributes: {},
      children: [],
      name: 'alt-text',
      text: ' y ',
    })
  return (
    abstractText({ name: kind, text: '', attributes: {}, children }) ===
    (alt ? 'y' : tex ? 'x' : '[See formula in PDF]')
  )
}
