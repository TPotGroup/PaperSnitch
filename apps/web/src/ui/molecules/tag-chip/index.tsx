import { Button } from '../../atoms/button/index.tsx'
import { Icon } from '../../atoms/icon/index.tsx'
import type { Tag } from '../../data.ts'
import css from './tag-chip.module.css'

type Props = { tag: Tag } & (
  | { pressed: boolean; onClick: () => void }
  | { pressed?: never; onClick?: never }
)

export function TagChip({ tag, pressed, onClick }: Props) {
  const label = (
    <>
      <span aria-hidden>{tag.emoji}</span>
      <span>{tag.label}</span>
    </>
  )
  const style = { color: tag.color }
  return onClick ? (
    <Button
      variant="quiet"
      className={css.chip}
      style={style}
      aria-pressed={pressed}
      onClick={onClick}
    >
      {label}
      <span aria-hidden style={{ visibility: pressed ? 'visible' : 'hidden' }}>
        <Icon name="check" size="small" />
      </span>
    </Button>
  ) : (
    <span className={css.chip} style={style}>
      {label}
    </span>
  )
}
