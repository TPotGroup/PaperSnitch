import { createFileRoute, notFound } from '@tanstack/react-router'
import { articles } from '../articles.ts'
import { ArticlePage } from '../ui/templates/article/index.tsx'

export const Route = createFileRoute('/blog/$slug')({
  loader: ({ params }) => {
    const article = articles.find(({ slug }) => slug === params.slug)
    if (!article) {
      notFound({ throw: true })
      throw Error('Missing article')
    }
    return article
  },
  head: ({ loaderData }) => ({
    meta: loaderData && [
      { title: loaderData.title + ' · PaperSnitch' },
      { name: 'description', content: loaderData.summary },
    ],
  }),
  component: BlogArticle,
})
function BlogArticle() {
  return <ArticlePage article={Route.useLoaderData()} />
}
