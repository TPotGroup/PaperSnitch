import type { UseQueryResult } from '@tanstack/react-query'
import type { Result } from './ui/data.ts'

export function result<T>(request: UseQueryResult<T>): Result<T> {
  if (request.isError)
    return {
      retry: () => {
        void request.refetch()
      },
    }
  if (request.isPending) return { loading: true }
  return { data: request.data }
}
