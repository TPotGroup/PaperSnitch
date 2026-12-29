import { execFileSync, spawn } from 'node:child_process'
import console from 'node:console'
import { createHash, randomBytes } from 'node:crypto'
import { once } from 'node:events'
import {
  existsSync,
  mkdirSync,
  readFileSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'
import process, { argv, env } from 'node:process'
import { setTimeout } from 'node:timers/promises'
import { URL } from 'node:url'
import { parseEnv } from 'node:util'

process.umask(0o077)
const home = resolve(
  env.XDG_DATA_HOME || join(homedir(), '.local/share'),
  'papersnitch',
)
const data = join(home, 'postgres')
const settings = join(home, 'storage.json')
const database = {
  ...env,
  DATABASE_URL:
    'postgresql://papersnitch@localhost:5432/postgres?host=' +
    encodeURIComponent(home),
  PGUSER: 'papersnitch',
  PGHOST: home,
  PGDATABASE: 'postgres',
  PGPORT: '5432',
}
for (const key of [
  'PGHOSTADDR',
  'PGSERVICE',
  'PGOPTIONS',
  'PGSSLMODE',
  'PGPASSWORD',
  'AWS_SESSION_TOKEN',
  'AWS_PROFILE',
])
  delete database[key]
const command = (name, args, config = database) =>
  execFileSync(name, args, { env: config, stdio: 'inherit' })
const docker = (args, config) =>
  execFileSync('docker', args, {
    env: config,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'inherit'],
  }).trim()
const workers = []
const stop = Promise.withResolvers()
process.once('SIGINT', () => stop.resolve())
process.once('SIGTERM', () => stop.resolve())

function service(name, args, config) {
  const child = spawn(name, args, {
    stdio: 'inherit',
    env: config,
    detached: true,
  })
  child.once('error', stop.reject)
  child.once('exit', (code) =>
    stop.reject(Error(name + ' stopped (' + code + ')')),
  )
  workers.push(child)
}

async function close(child) {
  if (child.exitCode !== null || child.signalCode || !child.pid) return
  const finished = once(child, 'exit')
  process.kill(-child.pid, 'SIGTERM')
  const expired = setTimeout(10000, true, { ref: false })
  if ((await Promise.race([finished, expired])) === true)
    process.kill(-child.pid, 'SIGKILL')
}

async function start() {
  const envFile = new URL('../.env', import.meta.url)
  const local = existsSync(envFile)
    ? parseEnv(readFileSync(envFile, 'utf8'))
    : {}
  const webPort = env.WEB_PORT ?? local.WEB_PORT ?? '3100'
  const webOrigin =
    env.WEB_ORIGIN ?? local.WEB_ORIGIN ?? 'http://127.0.0.1:' + webPort
  const webHost = new URL(webOrigin).hostname
  if (webHost.startsWith('.') || webHost.includes('*'))
    throw Error('Set WEB_ORIGIN to one exact hostname.')
  const bin = execFileSync('pg_config', ['--bindir'], {
    encoding: 'utf8',
  }).trim()
  database.PATH = bin + ':' + env.PATH
  mkdirSync(home, { recursive: true })
  if (!existsSync(join(data, 'PG_VERSION')))
    command('initdb', [
      '-D',
      data,
      '-U',
      'papersnitch',
      '--auth-local=trust',
      '--auth-host=reject',
      '--no-locale',
      '-E',
      'UTF8',
    ])
  command('pg_ctl', [
    '-D',
    data,
    '-l',
    join(home, 'postgres.log'),
    '-o',
    '-h \'\' -k "$PGHOST"',
    '-w',
    'start',
  ])
  let storage
  try {
    command('node', ['scripts/migrate.mjs'])
    const volume =
      'papersnitch-' +
      createHash('sha256').update(home).digest('hex').slice(0, 16)
    const credentials = {
      RUSTFS_ACCESS_KEY: randomBytes(10).toString('hex').toUpperCase(),
      RUSTFS_SECRET_KEY: randomBytes(32).toString('hex'),
    }
    storage = docker(
      [
        'run',
        '--rm',
        '--detach',
        '--publish',
        '127.0.0.1::9000',
        '--volume',
        volume + ':/data',
        '--env',
        'RUSTFS_ACCESS_KEY',
        '--env',
        'RUSTFS_SECRET_KEY',
        '--env',
        'RUSTFS_CONSOLE_ENABLE=false',
        'rustfs/rustfs:1.0.7',
        '/data',
      ],
      { ...env, ...credentials },
    )
    const endpoint = 'http://' + docker(['port', storage, '9000/tcp'])
    const bucket = {
      S3_BUCKET: 'papersnitch',
      AWS_REGION: 'us-east-1',
      AWS_ENDPOINT_URL_S3: endpoint,
      AWS_ACCESS_KEY_ID: credentials.RUSTFS_ACCESS_KEY,
      AWS_SECRET_ACCESS_KEY: credentials.RUSTFS_SECRET_KEY,
    }
    const backend = {
      ...database,
      ...bucket,
      HOST: '127.0.0.1',
      PORT: env.API_PORT ?? '3000',
      WEB_ORIGIN: webOrigin,
    }
    for (let attempt = 0; attempt < 60; attempt++) {
      try {
        const ready = await globalThis.fetch(endpoint + '/health/ready', {
          signal: globalThis.AbortSignal.timeout(1000),
        })
        if (ready.ok) break
      } catch (error) {
        if (attempt === 59) throw error
      }
      await setTimeout(500)
    }
    command('node', ['apps/worker/scripts/originals.mjs', 'init'], backend)
    writeFileSync(settings, JSON.stringify(bucket), { mode: 0o600 })
    service(
      'node_modules/.bin/bun',
      ['--no-env-file', 'apps/api/src/main.ts'],
      {
        ...backend,
        NODE_ENV: 'development',
        PAPERSNITCH_GITHUB_CLIENT_ID:
          env.PAPERSNITCH_GITHUB_CLIENT_ID ??
          local.PAPERSNITCH_GITHUB_CLIENT_ID,
        PAPERSNITCH_GITHUB_CLIENT_SECRET:
          env.PAPERSNITCH_GITHUB_CLIENT_SECRET ??
          local.PAPERSNITCH_GITHUB_CLIENT_SECRET,
      },
    )
    service(
      'node_modules/.bin/bun',
      ['--no-env-file', 'apps/worker/src/main.ts'],
      backend,
    )
    service(
      'pnpm',
      ['--filter', '@papersnitch/web', 'dev', '--port', webPort],
      {
        ...env,
        API_ORIGIN: 'http://127.0.0.1:' + backend.PORT,
        __VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS: webHost,
      },
    )
    console.log('Local data', home, 'and Docker volume', volume)
    await stop.promise
  } finally {
    await Promise.allSettled(workers.map(close))
    if (existsSync(settings)) unlinkSync(settings)
    try {
      if (storage) docker(['stop', storage])
    } finally {
      command('pg_ctl', ['-D', data, '-m', 'fast', '-w', 'stop'])
    }
  }
}

const [action, ...args] = argv.slice(2)
if (!action) await start()
else if (action === 'agent' || action === 'curate')
  command('node_modules/.bin/bun', [
    '--no-env-file',
    action === 'agent' ? 'apps/api/src/agent.ts' : 'apps/worker/src/curate.ts',
    ...args,
  ])
else if (action === 'status' && args.length === 0)
  command('node', ['apps/api/scripts/status.mjs'], {
    ...database,
    ...JSON.parse(readFileSync(settings, 'utf8')),
  })
else if (action === 'backup' && args.length === 1)
  command('node', ['apps/worker/scripts/originals.mjs', 'backup', ...args], {
    ...database,
    ...JSON.parse(readFileSync(settings, 'utf8')),
  })
else
  throw Error(
    'Expected local, local agent, local curate, local status or local backup <new directory>',
  )
