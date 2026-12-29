import { createRequest } from '@papersnitch/contracts'
import { submitWebRequest } from '@papersnitch/db'
import { accountConfig } from '../../accounts/providers.ts'
import { isAccountOrigin, session } from '../../accounts/routes.ts'
import type { Api } from '../../http.ts'

export function registerCreateRequestRoute(app: Api) {
  const { origin, providers } = accountConfig()
  return app.post(
    createRequest.path,
    ({ db, body, request }) =>
      submitWebRequest(
        db,
        body,
        isAccountOrigin(request, origin) ? session(request) : undefined,
        providers,
      ),
    createRequest,
  )
}
