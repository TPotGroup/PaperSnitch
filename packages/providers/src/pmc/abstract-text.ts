import type { JatsNode } from './jats.ts'

function name(node: JatsNode) {
  return node.name.replace(/^.*:/, '')
}

function script(value: string, sub: boolean) {
  const digits = sub ? '₀₁₂₃₄₅₆₇₈₉' : '⁰¹²³⁴⁵⁶⁷⁸⁹'
  if (/^\d+$/.test(value))
    return value.replace(/\d/g, (n) => digits.charAt(Number(n)))
  return (sub ? '_' : '^') + '(' + value + ')'
}

function mathText(node: JatsNode): string {
  const type = name(node)
  const text = node.text.trim()
  if (type === 'mo')
    return /^[=<>≤≥±×+−≈≠]$/u.test(text) ? ' ' + text + ' ' : text
  if (['mn', 'mi', 'mtext', '#text'].includes(type)) return text
  if (type === 'mspace') return ' '
  const children = node.children.filter((child) => child.name !== '#text')
  if (type === 'semantics' && children[0]) return mathText(children[0])
  const parts = children.map(mathText)
  if (parts.includes('')) return ''
  const [base, index, exponent] = parts
  if (type === 'math' || type === 'mrow' || type === 'mstyle')
    return parts.join('')
  if (type === 'msqrt') return '√(' + parts.join('') + ')'
  if (!base || !index) return ''
  if (type === 'msub' || type === 'msup')
    return base + script(index, type === 'msub')
  if (type === 'msubsup' && exponent)
    return base + script(index, true) + script(exponent, false)
  if (type === 'mfrac') return '(' + base + ')/(' + index + ')'
  return ''
}

function texText(value: string) {
  const body =
    /\\begin\{document\}([\s\S]*?)\\end\{document\}/.exec(value)?.[1] ?? value
  if (/\\(?:documentclass|usepackage|begin\{document\})/.test(body)) return ''
  return body
    .trim()
    .replace(/^\${1,2}|\${1,2}$/g, '')
    .trim()
}

function formula(node: JatsNode): string {
  const options =
    node.children.find((child) => name(child) === 'alternatives') ?? node
  const math = options.children.find((child) => name(child) === 'math')
  const alt = options.children.find((child) => name(child) === 'alt-text')
  const tex = options.children.find((child) => name(child) === 'tex-math')
  return (
    (math && mathText(math).trim()) ||
    alt?.text.trim() ||
    math?.attributes.alttext ||
    (tex && texText(tex.text)) ||
    (options === node &&
      node.name !== 'alternatives' &&
      !tex &&
      !math &&
      options.text.trim()) ||
    '[See formula in PDF]'
  )
}

export function abstractText(node: JatsNode): string {
  const type = name(node)
  if (
    type === 'inline-formula' ||
    type === 'disp-formula' ||
    type === 'alternatives'
  )
    return formula(node)
  if (type === 'math') return mathText(node).trim() || '[See formula in PDF]'
  if (type === 'tex-math') return texText(node.text) || '[See formula in PDF]'
  if (type === 'sub' || type === 'sup') return script(node.text, type === 'sub')
  const text = node.children.length
    ? node.children.map(abstractText).join('')
    : node.text
  if (type === 'title') return text.trim().replace(/[:.]?$/, ':') + ' '
  if (type === 'p') return text.replace(/^[.:]\s+/u, '') + ' '
  return text
}
