import type { Article } from '../../article.ts'
import { Text } from '../../atoms/text/index.tsx'
import { ArticleList } from '../../organisms/article-list/index.tsx'
import css from './blog.module.css'

export function Blog({ articles }: { articles: Article[] }) {
  return (
    <div className={css.blog}>
      <div className={css.intro}>
        <Text variant="title">When medical evidence fails</Text>
        <Text variant="reading">
          Papers with manipulated or unreliable data have reached hospital
          wards, clinical trials and drug research. These articles explain what
          happened, who found it and what is still unknown.
        </Text>
      </div>
      <ArticleList articles={articles} titleAs="h2" />
    </div>
  )
}
