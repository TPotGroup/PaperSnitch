import { createFileRoute, notFound, redirect } from '@tanstack/react-router'

export const Route = createFileRoute('/blog/$slug')({
  beforeLoad: ({ params }) => {
    if (params.slug === 'how-to-check-a-paper')
      redirect({ to: '/guide', statusCode: 308, throw: true })
    notFound({ throw: true })
  },
})
