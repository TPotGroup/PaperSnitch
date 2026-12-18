import { listQuestions } from '@papersnitch/contracts'
import { selectQuestions } from '@papersnitch/db'
import type { Api } from '../../http.ts'

export function registerListQuestionsRoute(app: Api) {
  return app.get(
    listQuestions.path,
    ({ db, params, query }) => selectQuestions(db, { ...params, ...query }),
    listQuestions,
  )
}
