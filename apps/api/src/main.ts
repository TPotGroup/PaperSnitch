import { env, once } from 'node:process'
import { createDatabase } from '@papersnitch/db'
import { createApi } from './api.ts'

const db = createDatabase()
const app = createApi(db).listen({
  hostname: env.HOST ?? '127.0.0.1',
  port: Number(env.PORT ?? 3000),
})

async function stop() {
  await app.stop()
  await db.$client.end()
}
once('SIGINT', () => void stop())
once('SIGTERM', () => void stop())
