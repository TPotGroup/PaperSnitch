import { result } from '../../apps/web/src/result.ts'

let status!: 'error' | 'pending' | 'success'
let value!: 0 | 1
export function queryView() {
  const view = result<number>({
    isError: status === 'error',
    isPending: status === 'pending',
    data: value,
  } as Parameters<typeof result<number>>[0])
  if (status === 'error')
    return 'retry' in view && typeof view.retry === 'function'
  if (status === 'pending')
    return 'loading' in view && Object.is(view.loading, true)
  return 'data' in view && view.data === value
}
