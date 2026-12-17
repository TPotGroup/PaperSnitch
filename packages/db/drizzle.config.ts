import { env } from 'node:process'
import { defineConfig } from 'drizzle-kit'
import { databaseEnv } from './src/connection/env.ts'

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/*.ts',
  ...(env.DATABASE_URL === undefined
    ? {}
    : { dbCredentials: { url: databaseEnv().DATABASE_URL } }),
  out: './drizzle',
})
