import type { ComponentProps } from 'react'
import { Button } from '../../atoms/button/index.tsx'
import { Icon } from '../../atoms/icon/index.tsx'
import { TextField } from '../text-field/index.tsx'
import css from './search-bar.module.css'

type Props = ComponentProps<typeof TextField> & {
  action: string
  iconOnly?: boolean
}

export function SearchBar({ action, iconOnly = false, ...field }: Props) {
  return (
    <div className={css.search}>
      <div className={css.bar}>
        <TextField {...field} />
        {iconOnly ? (
          <Button type="submit" iconOnly aria-label={action}>
            <Icon name="search" />
          </Button>
        ) : (
          <Button type="submit">{action}</Button>
        )}
      </div>
    </div>
  )
}
