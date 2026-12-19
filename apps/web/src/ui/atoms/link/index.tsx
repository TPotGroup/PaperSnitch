import type { ComponentProps } from 'react'
import { Icon } from '../icon/index.tsx'
import css from './link.module.css'

type Props = Omit<ComponentProps<'a'>, 'target'> & {
  href: string
  newTab?: boolean
}

export function Link({
  newTab = false,
  rel,
  className,
  children,
  ...props
}: Props) {
  return (
    <a
      {...props}
      className={[css.link, className].filter(Boolean).join(' ')}
      target={newTab ? '_blank' : undefined}
      rel={
        newTab ? [rel, 'noopener noreferrer'].filter(Boolean).join(' ') : rel
      }
    >
      {children}
      {newTab && (
        <>
          {'\u00a0'}
          <Icon name="external" size="small" label="Opens in a new tab" />
        </>
      )}
    </a>
  )
}
