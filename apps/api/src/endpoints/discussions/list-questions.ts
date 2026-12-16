import { listQuestions } from '@papersnitch/contracts'
import type { Api } from '../../http.ts'

export function listQuestionsRoute(app: Api) {
  return app.get(
    listQuestions.path,
    ({ params, query, services }) =>
      services.listQuestions({ ...params, ...query }),
    listQuestions,
  )
}
