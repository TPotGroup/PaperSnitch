import { listQuestions } from '@papersnitch/contracts'
import { selectQuestions } from '@papersnitch/db'
import type { Api } from '../../http.ts'

export function registerListQuestionsRoute(app: Api) {
  return app.get(
    listQuestions.path,
    ({ db, query }) => selectQuestions(db, query),
    listQuestions,
  )
}
