import { createFileRoute } from '@tanstack/react-router'
import { articles } from '../articles.ts'
import { ArticlePage } from '../ui/templates/article/index.tsx'

const guide = articles.find((article) => article.guide)
if (!guide) throw Error('Missing paper review guide')

export const Route = createFileRoute('/guide')({
  head: () => ({
    meta: [
      { title: guide.title + ' · PaperSnitch' },
      { name: 'description', content: guide.summary },
    ],
  }),
  component: () => <ArticlePage article={guide} />,
})
