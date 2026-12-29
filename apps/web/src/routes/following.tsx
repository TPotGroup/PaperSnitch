import { createFileRoute, redirect } from '@tanstack/react-router'

export const Route = createFileRoute('/following')({
  beforeLoad: () => {
    redirect({
      throw: true,
      to: '/account',
      search: {
        section: 'following',
        filter: 'all',
        page: 1,
        signin: undefined,
      },
      replace: true,
    })
  },
})
