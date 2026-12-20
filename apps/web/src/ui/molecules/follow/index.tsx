import { useContext } from 'react'
import {
  follow,
  remove,
  StartFollowing,
  targetKey,
  useFollowing,
  type Target,
} from '../../../following.ts'
import { Button } from '../../atoms/button/index.tsx'
import { Link } from '../../atoms/link/index.tsx'
import { Text } from '../../atoms/text/index.tsx'
import css from './follow.module.css'

export function Follow({ target }: { target: Target }) {
  const { items, stored } = useFollowing()
  const begin = useContext(StartFollowing)
  const saved = items.find(
    (item) => targetKey(item.target) === targetKey(target),
  )
  const label = target.kind === 'topic' ? target.title : target.kind
  return (
    <span className={css.actions}>
      <Button
        variant="quiet"
        aria-pressed={!!saved}
        onClick={() => {
          if (saved) remove(saved)
          else void follow(target, begin)
        }}
      >
        {saved ? 'Unfollow ' : 'Follow '}
        {label}
      </Button>
      {saved && <Link href="/following">View updates</Link>}
      {!stored && (
        <Text as="span" variant="caption" role="alert">
          Check browser storage to save changes.
        </Text>
      )}
    </span>
  )
}
