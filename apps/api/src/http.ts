import { NotFoundError } from '@papersnitch/core'
import { Elysia } from 'elysia'
import { authentication } from './middleware/authentication.ts'
import { createServices, type Dependencies } from './services.ts'

export type Api = ReturnType<typeof createHttpApp>

export function createHttpApp(deps: Dependencies) {
  return new Elysia()
    .decorate('services', createServices(deps))
    .use(authentication(deps.authenticate))
    .onError(({ code, error, status }) => {
      if (code === 'VALIDATION' && error.type !== 'response')
        return status(422, 'Invalid request')
      if (code === 'NOT_FOUND' || error instanceof NotFoundError)
        return status(404, 'Not found')
      return status(500, 'Internal error')
    })
}
