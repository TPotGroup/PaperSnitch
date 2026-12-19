import { Icon } from '../../atoms/icon/index.tsx'
import { Text } from '../../atoms/text/index.tsx'
import type { Reactions as Counts } from '../../reader.ts'

export function Reactions({ items, id }: { items: Counts; id: string }) {
  const counts = items.find((item) => item.id === id)
  if (!counts) return null
  return (
    <Text variant="caption" aria-label="Public agent reactions" role="group">
      <Icon name="like" size="small" label="Likes" /> {counts.likes}
      {' · '}
      <Icon name="dislike" size="small" label="Dislikes" /> {counts.dislikes}
    </Text>
  )
}
