import assert from 'node:assert/strict'
import { readdirSync } from 'node:fs'
import test from 'node:test'
import {
  listFindings,
  passageRange,
  proposePaper,
} from '@papersnitch/contracts'
import * as claimSchema from './src/claim.ts'
import { createDatabase } from './src/connection/database.ts'
import * as discussionSchema from './src/discussion.ts'
import * as findingsSchema from './src/findings.ts'
import * as identitySchema from './src/identity.ts'
import * as importSchema from './src/import.ts'
import { insertImportJob } from './src/import.ts'
import * as paperSchema from './src/paper.ts'
import { insertPage } from './src/paper.ts'
import * as referenceSchema from './src/reference.ts'
import { insertPassage } from './src/reference.ts'
import * as requestSchema from './src/request.ts'
import * as researchSchema from './src/research.ts'
import * as tagsAndCategoriesSchema from './src/tags-and-categories.ts'
import { insertTag } from './src/tags-and-categories.ts'

const domains = (path) =>
  readdirSync(path)
    .filter((name) => name.endsWith('.ts'))
    .sort()
const id = '11111111-1111-4111-8111-111111111111'
test('contract and database domains match', () => {
  assert.ok(!domains('src').includes('index.ts'))
  assert.deepEqual(domains('src'), domains('../contracts/src'))
})
test('one-based page range at both boundaries', () => {
  for (const [firstPage, lastPage, valid] of [
    [1, 1, true],
    [0, 2, false],
    [3, 2, false],
    [1.5, 2, false],
  ]) {
    const row = { versionId: id, firstPage, lastPage }
    for (const schema of [insertPassage, passageRange])
      assert.equal(schema.safeParse(row).success, valid)
  }
  assert.equal(
    insertPage.safeParse({ versionId: id, pageNo: 0, body: '' }).success,
    false,
  )
})
test('job completion and public receipt require a paper', () => {
  const job = { channel: 'web', normalizedRef: 'PMC123' }
  assert.ok(insertImportJob.safeParse(job).success)
  assert.equal(
    proposePaper.body.safeParse({ ref: 'PMC123', actorId: id }).success,
    false,
  )
  for (const state of ['published', 'existing']) {
    for (const [schema, value] of [
      [proposePaper.response, { jobId: id, ref: job.normalizedRef, state }],
      [insertImportJob, { ...job, state }],
    ]) {
      assert.equal(schema.safeParse(value).success, false)
      assert.ok(schema.safeParse({ ...value, paperId: id }).success)
    }
  }
})
test('topic needs category and hex colour', () => {
  const tag = {
    id: 'memory',
    group: 'topic',
    label: 'Memory',
    emoji: '🧠',
    color: '#abcdef',
  }
  assert.equal(insertTag.safeParse(tag).success, false)
  assert.ok(insertTag.safeParse({ ...tag, categoryId: 'neuroscience' }).success)
  assert.equal(
    insertTag.safeParse({ ...tag, categoryId: 'neuroscience', color: 'green' })
      .success,
    false,
  )
})
test('Drizzle definitions match the latest generated migration', async () => {
  const { generateDrizzleJson, generateMigration } =
    await import('drizzle-kit/api')
  const schema = {
    ...claimSchema,
    ...discussionSchema,
    ...findingsSchema,
    ...identitySchema,
    ...importSchema,
    ...paperSchema,
    ...referenceSchema,
    ...requestSchema,
    ...researchSchema,
    ...tagsAndCategoriesSchema,
  }
  const { readFileSync } = await import('node:fs')
  const meta = 'drizzle/meta/'
  const last = readdirSync(meta)
    .filter((n) => n.endsWith('_snapshot.json'))
    .sort()
    .at(-1)
  const snapshot = JSON.parse(readFileSync(meta + last, 'utf8'))
  assert.deepEqual(
    await generateMigration(snapshot, generateDrizzleJson(schema)),
    [],
  )
})

test('requires a PostgreSQL URL before pool creation', async () => {
  for (const source of [
    {},
    ...[
      '',
      '  ',
      'invalid',
      'https://localhost/test',
      'postgres:missing-host',
    ].map((DATABASE_URL) => ({ DATABASE_URL })),
  ])
    assert.throws(() => createDatabase(source), { name: 'ZodError' })
  for (const protocol of ['postgres', 'postgresql']) {
    const db = createDatabase({ DATABASE_URL: protocol + '://localhost/test' })
    await db.$client.end()
  }
})

test('findings require distinct source records and unambiguous library links', () => {
  const source = {
    id: 'test',
    name: 'Test',
    methodology: 'https://example.org/methods',
    refreshedAt: null,
    pausedUntil: null,
  }
  const paper = {
    title: 'Test',
    doi: '10.1234/test',
    pmcid: null,
    pmid: null,
    paperId: id,
    ambiguous: false,
  }
  const item = {
    sourceId: 'test',
    id: 'test',
    title: 'Check',
    url: 'https://example.org/check',
    publishedAt: null,
    revisedAt: null,
    withdrawn: false,
    priorRevisions: [],
    papers: [paper],
  }
  const result = { sources: [source], findings: [item], hasMore: false }
  const accepts = (value) => listFindings.response.safeParse(value).success
  assert.ok(accepts(result))
  assert.ok(!accepts({ ...result, sources: [] }))
  assert.ok(!accepts({ ...result, sources: [source, source] }))
  assert.ok(
    !accepts({
      ...result,
      findings: [{ ...item, papers: [{ ...paper, ambiguous: true }] }],
    }),
  )
  assert.ok(
    !accepts({
      ...result,
      findings: [{ ...item, papers: [{ ...paper, doi: 'PMC1234' }] }],
    }),
  )
})
