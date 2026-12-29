import { createFileRoute, notFound, redirect } from '@tanstack/react-router'
import { articles } from '../articles.ts'
import { ArticlePage } from '../ui/templates/article/index.tsx'

export const Route = createFileRoute('/blog/$slug')({
  beforeLoad: ({ params }) => {
    if (params.slug === 'how-to-check-a-paper')
      redirect({ to: '/guide', statusCode: 308, throw: true })
    const article = articles.find((item) => item.slug === params.slug)
    if (!article) return notFound({ throw: true }) as never
    return { article }
  },
  head: ({ params }) => ({
    meta: [
      {
        title:
          (articles.find((entry) => entry.slug === params.slug)?.title ??
            'Post') + ' · PaperSnitch',
      },
    ],
  }),
  component: Post,
})

function Post() {
  const { article } = Route.useRouteContext()
  return <ArticlePage article={article} />
}
