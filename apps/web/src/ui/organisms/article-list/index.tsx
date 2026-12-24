import type { Article } from '../../article.ts'
import { Link } from '../../atoms/link/index.tsx'
import { Text } from '../../atoms/text/index.tsx'
import css from './article-list.module.css'

type Props = { articles: Article[]; titleAs?: 'h2' | 'h3' }

export function ArticleList({ articles, titleAs = 'h3' }: Props) {
  return (
    <ul className={css.list}>
      {articles.map(({ slug, title, summary, subject, status }) => (
        <li key={slug}>
          <div>
            <Text variant="subheading" as={titleAs}>
              <Link href={'/blog/' + slug}>{title}</Link>
            </Text>
            <Text variant="label">
              {status} <Text variant="caption">{subject}</Text>
            </Text>
          </div>
          <Text>{summary}</Text>
        </li>
      ))}
    </ul>
  )
}
