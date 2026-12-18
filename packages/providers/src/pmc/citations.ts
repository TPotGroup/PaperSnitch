import { prepareCitations } from '@papersnitch/core'
import { all, first, type JatsNode } from './jats.ts'

function citationText(node: JatsNode): string {
  if (!node.children.length) return node.text
  const structured = ['element-citation', 'person-group', 'name'].includes(
    node.name,
  )
  return node.children
    .map((child) => {
      const value = citationText(child)
      return child.name === 'pub-id' ? ' ' + value + ' ' : value
    })
    .join(structured ? ' ' : '')
}

export function articleCitations(root: JatsNode) {
  const lists = all(first(root, 'back'), 'ref-list')
  if (!lists.length) return
  const references = lists.flatMap((list) => all(list, 'ref'))
  return prepareCitations(
    references.map((ref) => {
      const referenceNumber = ref.children
        .find((n) => n.name === 'label')
        ?.text.trim()
      const entry = ref.children
        .filter((n) => n.name !== 'label')
        .map(citationText)
        .join(' ')
        .trim()
        .replace(/\s+/gu, ' ')
      const dois = all(ref, 'pub-id')
        .filter((id) => id.attributes['pub-id-type'] === 'doi')
        .map((id) => id.text)
      return { entry, dois, ...(referenceNumber && { referenceNumber }) }
    }),
  )
}
