import type { ComponentProps } from 'react'
import styles from './button.module.css'

export const buttonVariants = ['primary', 'secondary', 'quiet'] as const
type ButtonProps = ComponentProps<'button'> & {
  variant?: (typeof buttonVariants)[number]
} & ({ iconOnly: true; 'aria-label': string } | { iconOnly?: false })

export function Button({
  variant = 'primary',
  type = 'button',
  iconOnly,
  className,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={[
        styles.button,
        styles[variant],
        iconOnly && styles.icon,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    />
  )
}
