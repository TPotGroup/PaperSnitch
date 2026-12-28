import { Link } from '../../atoms/link/index.tsx'
import { Text } from '../../atoms/text/index.tsx'
import type { Paper } from '../../data.ts'
import css from './author-list.module.css'

const names = new Intl.ListFormat('en')

export function AuthorList({
  authors,
  authorOrcids,
}: Pick<Paper, 'authors' | 'authorOrcids'>) {
  let author = 0
  return (
    <Text className={css.byline}>
      {authors.length ? (
        <>
          By{' '}
          <Text variant="strong">
            {names.formatToParts(authors).map(({ type, value }, index) => {
              if (type === 'literal') return value
              const orcid = authorOrcids?.[author++]
              return (
                <Link
                  key={index}
                  aria-label={
                    orcid ? value + ' on ORCID' : 'Search PubMed for ' + value
                  }
                  href={
                    orcid
                      ? 'https://orcid.org/' + orcid
                      : 'https://pubmed.ncbi.nlm.nih.gov/?term=' +
                        encodeURIComponent(
                          '"' +
                            value.replaceAll('"', '') +
                            '"[Full Author Name]',
                        )
                  }
                >
                  {value}
                </Link>
              )
            })}
          </Text>
        </>
      ) : (
        'Authors unavailable'
      )}
    </Text>
  )
}
