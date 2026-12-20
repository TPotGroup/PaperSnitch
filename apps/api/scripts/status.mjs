import console from 'node:console'
import { createHash } from 'node:crypto'
import process from 'node:process'
import { GetObjectCommand, S3Client } from '@aws-sdk/client-s3'
import { createDatabase } from '@papersnitch/db'

async function inspect(db) {
  const {
    rows: [imports],
  } = await db.query(`
    select count(*) filter (where state='queued')::int as queued,
      count(*) filter (where state='retry')::int as retry,
      count(*) filter (where state='held')::int as held,
      count(*) filter (where state='rejected')::int as rejected,
      count(*) filter (where state='held' and reason in ('import-failed','lease-expired'))::int as failed,
      count(*) filter (where pending and lease_until>now())::int as running,
      count(*) filter (where pending and lease_until<=now())::int as "expiredLeases",
      greatest(0, extract(epoch from now() - min(greatest(next_run,lease_until))
        filter (where pending)))::int as "oldestDueSeconds",
      (select count(*)::int from saved_searches where failures>0 and next_run is not null) as "failingSearches"
    from (select state, reason, lease_until, next_run, state in ('queued','retry') as pending from import_jobs) j`)
  const {
    rows: [questions],
  } = await db.query(`
    select count(*) filter(where status='open')::int as open,
      count(*) filter(where status='in_progress')::int as "inProgress",
      (select count(*)::int from requests where discussion_id is null) as "unansweredRequests"
    from (
      select coalesce((
        select p.entry->>'status' from claim_findings p
        where p.subject_id=q.id and p.entry->>'kind'='progress'
        order by p.position desc limit 1
      ), 'open') as status
      from claim_findings q where q.entry->>'kind'='question'
    ) q`)
  const {
    rows: [sample],
  } = await db.query(
    'select object_key, sha256 from paper_versions order by created_at desc, id desc limit 1',
  )
  return { imports, questions, sample }
}

async function checkOriginal(sample) {
  const Bucket = process.env.S3_BUCKET
  if (!Bucket) throw Error('Missing document bucket')
  if (!sample) return 'empty library'
  const client = new S3Client({ forcePathStyle: true })
  try {
    const { Body } = await client.send(
      new GetObjectCommand({ Bucket, Key: sample.object_key }),
      { abortSignal: globalThis.AbortSignal.timeout(15000) },
    )
    const hash = createHash('sha256')
    for await (const chunk of Body) hash.update(chunk)
    if (hash.digest('hex') !== sample.sha256) throw Error('Damaged original')
    return 'latest original verified'
  } finally {
    client.destroy()
  }
}

let stage = 'database'
const timeout = globalThis.setTimeout(() => {
  console.error(JSON.stringify({ ready: false, stage, timeout: true }))
  process.exit(1)
}, 30000)
try {
  const db = createDatabase()
  try {
    const { imports, questions, sample } = await inspect(db.$client)
    stage = 'storage'
    const storage = await checkOriginal(sample)
    const stalled = imports.oldestDueSeconds >= 900
    console.log(
      JSON.stringify({ ready: true, storage, imports, questions, stalled }),
    )
    if (stalled && process.argv[2] !== '--ready') process.exitCode = 2
  } finally {
    await db.$client.end()
  }
} catch {
  console.error(JSON.stringify({ ready: false, stage }))
  process.exitCode = 1
} finally {
  globalThis.clearTimeout(timeout)
}
