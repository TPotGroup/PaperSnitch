import { execFileSync } from 'node:child_process'
import { env } from 'node:process'
import { URL } from 'node:url'
import '../packages/db/migrate.mjs'

const url = new URL(env.DATABASE_URL)
const password =
  url.searchParams.get('password') ?? decodeURIComponent(url.password)
url.password = ''
url.searchParams.delete('password')
execFileSync(
  'psql',
  [
    '-X',
    '-q',
    '--no-password',
    '--dbname',
    url.href,
    '-f',
    'packages/db/seed.sql',
  ],
  {
    env: password ? { ...env, PGPASSWORD: password } : env,
    stdio: 'inherit',
  },
)
