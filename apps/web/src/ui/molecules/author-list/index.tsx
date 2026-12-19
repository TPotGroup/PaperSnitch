import { Text } from '../../atoms/text/index.tsx'
import type { Paper } from '../../data.ts'
import css from './author-list.module.css'

const names = new Intl.ListFormat('en')

export function AuthorList({ authors }: { authors: Paper['authors'] }) {
  return (
    <Text className={css.byline}>
      {authors.length ? (
        <>
          By <Text variant="strong">{names.format(authors)}</Text>
        </>
      ) : (
        'Authors unavailable'
      )}
    </Text>
  )
}
