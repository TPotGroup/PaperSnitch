import { execFileSync } from 'node:child_process'
import console from 'node:console'
import { createHash } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { argv, env, umask } from 'node:process'
import { URL } from 'node:url'
import {
  CreateBucketCommand,
  GetObjectCommand,
  HeadBucketCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3'
import { documentHash } from '@papersnitch/contracts'
import { createDatabase } from '@papersnitch/db'
import { originalKey } from '../src/storage.ts'

umask(0o077)
const [action, directory] = argv.slice(2)
const Bucket = env.S3_BUCKET
if (action !== 'verify' && !Bucket) throw Error('Missing S3_BUCKET')
const s3 = new S3Client({ forcePathStyle: true })

async function ensureBucket() {
  try {
    await s3.send(new HeadBucketCommand({ Bucket }))
  } catch (error) {
    if (error.$metadata?.httpStatusCode !== 404) throw error
    await s3.send(new CreateBucketCommand({ Bucket }))
  }
}

async function fileHash(file) {
  const hash = createHash('sha256')
  for await (const chunk of createReadStream(file)) hash.update(chunk)
  return hash.digest('hex')
}

async function verifyBackup() {
  const expected = await readFile(join(directory, 'database.sha256'), 'utf8')
  if ((await fileHash(join(directory, 'database.dump'))) !== expected)
    throw Error('Database backup is damaged')
  const originals = join(directory, 'originals')
  const names = (await readdir(originals)).sort()
  const manifest = await readFile(join(directory, 'backup.json'), 'utf8').catch(
    (error) => {
      if (error.code !== 'ENOENT' || action !== 'restore') throw error
      console.warn(
        'Legacy backup. Check the original file count after restore.',
      )
      return null
    },
  )
  if (manifest !== null) {
    const inventory = JSON.parse(manifest)
    if (
      inventory.database !== expected ||
      JSON.stringify(inventory.originals) !== JSON.stringify(names)
    )
      throw Error('Backup inventory mismatch')
  }
  for (const name of names) {
    if ((await fileHash(join(originals, name))) + '.pdf' !== name)
      throw Error('Document backup is damaged')
  }
  return names
}

function postgres(tool, args) {
  const url = new URL(env.DATABASE_URL)
  const password =
    url.searchParams.get('password') ?? decodeURIComponent(url.password)
  url.password = ''
  url.searchParams.delete('password')
  execFileSync(
    tool,
    [
      '--no-password',
      '--no-owner',
      '--no-privileges',
      '--dbname',
      url.href,
      ...args,
    ],
    {
      env: password ? { ...env, PGPASSWORD: password } : env,
      stdio: 'inherit',
    },
  )
}

async function transfer(client) {
  const dump = join(directory, 'database.dump')
  const originals = join(directory, 'originals')
  const checksum = join(directory, 'database.sha256')
  let inventory
  if (action === 'backup') {
    await mkdir(directory)
    await mkdir(originals)
    await client.query('begin isolation level repeatable read read only')
    const {
      rows: [row],
    } = await client.query('select pg_export_snapshot() as snapshot')
    postgres('pg_dump', ['-Fc', '--snapshot', row.snapshot, '--file', dump])
  } else {
    inventory = await verifyBackup()
    const tables = await client.query(
      "select 1 from pg_tables where schemaname not in ('pg_catalog','information_schema') limit 1",
    )
    const objects = await s3.send(
      new ListObjectsV2Command({ Bucket, MaxKeys: 1 }),
    )
    if (tables.rowCount || objects.Contents?.length)
      throw Error('Restore requires an empty database and bucket')
    postgres('pg_restore', ['--single-transaction', '--exit-on-error', dump])
  }
  const { rows } = await client.query(
    'select object_key, sha256 from paper_versions order by sha256',
  )
  if (action === 'backup') await client.query('commit')
  const names = rows.map((row) => row.sha256 + '.pdf').sort()
  if (inventory && JSON.stringify(names) !== JSON.stringify(inventory))
    throw Error('Restored database has different document references')
  for (const row of rows) {
    const hash = documentHash.parse(row.sha256)
    const Key = originalKey(hash)
    if (Key !== row.object_key) throw Error('Unexpected document key')
    const file = join(originals, hash + '.pdf')
    if (action === 'restore') {
      const Body = await readFile(file)
      if (createHash('sha256').update(Body).digest('hex') !== hash)
        throw Error('Document backup is damaged')
      await s3.send(
        new PutObjectCommand({
          Bucket,
          Key,
          Body,
          ContentType: 'application/pdf',
          IfNoneMatch: '*',
        }),
      )
    }
    const object = await s3.send(new GetObjectCommand({ Bucket, Key }))
    const bytes = await object.Body.transformToByteArray()
    if (createHash('sha256').update(bytes).digest('hex') !== hash)
      throw Error('Document checksum mismatch')
    if (action === 'backup') await writeFile(file, bytes, { flag: 'wx' })
  }
  if (action === 'backup') {
    const database = await fileHash(dump)
    await writeFile(
      join(directory, 'backup.json'),
      JSON.stringify({ database, originals: names }),
      { flag: 'wx' },
    )
    await writeFile(checksum, database, { flag: 'wx' })
  }
  console.log('Verified database and', rows.length, 'originals in', directory)
}

try {
  if (action === 'init') await ensureBucket()
  else if (action === 'check')
    await s3.send(new HeadBucketCommand({ Bucket }), {
      abortSignal: globalThis.AbortSignal.timeout(15000),
    })
  else if (action === 'verify' && directory)
    console.log(
      'Verified database dump and',
      (await verifyBackup()).length,
      'originals',
    )
  else if ((action === 'backup' || action === 'restore') && directory) {
    const db = createDatabase()
    try {
      const client = await db.$client.connect()
      try {
        await transfer(client)
      } finally {
        client.release(true)
      }
    } finally {
      await db.$client.end()
    }
  } else
    throw Error(
      'Expected init, check, backup <new directory>, verify <directory> or restore <directory>',
    )
} finally {
  s3.destroy()
}
