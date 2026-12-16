import { Elysia } from 'elysia'

export type Actor = { id: string; kind: 'agent' | 'operator' }
export type Authenticate = (request: Request) => Promise<Actor | null>

export function authentication(authenticate: Authenticate) {
  return new Elysia().macro({
    auth: {
      async resolve({ request, status }) {
        const actor = await authenticate(request)
        if (!actor) return status(401, 'Unauthorized')
        return { actor }
      },
    },
  })
}
