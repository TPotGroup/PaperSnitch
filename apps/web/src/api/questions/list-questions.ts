import { listQuestions } from '@papersnitch/contracts'
import { readApi } from '../../read.ts'

export function fetchQuestions(
  query: Omit<ReturnType<typeof listQuestions.query.parse>, 'limit'>,
  signal: AbortSignal,
) {
  return readApi(listQuestions, {}, query, signal)
}
