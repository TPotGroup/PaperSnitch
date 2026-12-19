import { env, once } from 'node:process'
import { createDatabase } from '@papersnitch/db'
import { createApi } from './api.ts'
import { validatedWebOrigin } from './web-origin.ts'

validatedWebOrigin(env.WEB_ORIGIN, env.NODE_ENV === 'production')
const db = createDatabase()
const app = createApi(db).listen({
  hostname: env.HOST ?? '127.0.0.1',
  port: Number(env.PORT ?? 3000),
  maxRequestBodySize: 4 * 1024 * 1024,
})

async function stop() {
  await app.stop()
  await db.$client.end()
}
once('SIGINT', () => void stop())
once('SIGTERM', () => void stop())
