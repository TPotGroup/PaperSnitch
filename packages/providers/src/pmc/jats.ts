import { XMLParser } from 'fast-xml-parser'
import { SyntaxValidator } from 'fast-xml-validator'
import { z } from 'zod'

export type JatsNode = {
  name: string
  attributes: Record<string, string>
  children: JatsNode[]
  text: string
}
const parser = new XMLParser({
  preserveOrder: true,
  ignoreAttributes: false,
  attributeNamePrefix: '',
  trimValues: false,
  parseTagValue: false,
  ignoreDeclaration: true,
})
const nodes = z.array(z.record(z.string(), z.unknown()))
const attributes = z.record(z.string(), z.string())

function parseJatsNodes(data: unknown): JatsNode[] {
  return nodes.parse(data).map((item) => {
    const name = Object.keys(item).find((key) => key !== ':@')
    if (!name) throw Error('Empty XML node')
    const value = item[name]
    const children = typeof value === 'string' ? [] : parseJatsNodes(value)
    return {
      name,
      children,
      attributes: attributes.parse(item[':@'] ?? {}),
      text:
        typeof value === 'string'
          ? value
          : children.map((c) => c.text).join(''),
    }
  })
}

export function article(xml: string) {
  if (/<!ENTITY/i.test(xml)) throw Error('Unsupported XML entity')
  SyntaxValidator.validate(xml)
  const [root, ...extra] = parseJatsNodes(parser.parse(xml))
  if (!root || root.name !== 'article' || extra.length)
    throw Error('Expected one PMC article')
  return root
}

export function all(node: JatsNode | undefined, name: string): JatsNode[] {
  if (!node) return []
  return node.children.flatMap((child) =>
    child.name === name ? [child] : all(child, name),
  )
}

export function first(
  node: JatsNode | undefined,
  name: string,
): JatsNode | undefined {
  if (!node) return
  for (const child of node.children) {
    if (child.name === name) return child
    const match = first(child, name)
    if (match) return match
  }
  return undefined
}

export function text(node: JatsNode | undefined, name: string) {
  return first(node, name)?.text.trim()
}
