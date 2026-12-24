import { createFileRoute } from '@tanstack/react-router'
import { articles } from '../articles.ts'
import { Blog } from '../ui/templates/blog/index.tsx'

export const Route = createFileRoute('/blog/')({
  head: () => ({
    meta: [
      { title: 'When medical evidence fails · PaperSnitch' },
      {
        name: 'description',
        content:
          'Retracted and disputed medical research, who found the problems and what is still unknown.',
      },
    ],
  }),
  component: () => <Blog articles={articles} />,
})
