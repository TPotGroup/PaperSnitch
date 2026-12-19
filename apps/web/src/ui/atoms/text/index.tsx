import type { HTMLAttributes } from 'react'
import styles from './text.module.css'

const tags = {
  title: 'h1',
  heading: 'h2',
  subheading: 'h3',
  body: 'p',
  reading: 'p',
  label: 'span',
  caption: 'span',
  quote: 'blockquote',
  citation: 'cite',
  code: 'code',
  strong: 'strong',
  emphasis: 'em',
  highlight: 'mark',
  deleted: 'del',
  subscript: 'sub',
  superscript: 'sup',
} as const
export type TextVariant = keyof typeof tags
export const textVariants = Object.keys(tags) as TextVariant[]

type TextProps = HTMLAttributes<HTMLElement> & {
  variant?: TextVariant
  as?: (typeof tags)[TextVariant] | 'h4' | 'h5' | 'h6' | 'small' | 'figcaption'
}

export function Text({
  variant = 'body',
  as: Tag = tags[variant],
  className,
  ...props
}: TextProps) {
  return (
    <Tag
      className={[styles.text, styles[variant], className]
        .filter(Boolean)
        .join(' ')}
      {...props}
    />
  )
}
