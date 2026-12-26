import assert from 'node:assert/strict'
import console from 'node:console'
import { setTimeout } from 'node:timers/promises'
import { URL } from 'node:url'
import {
  findingSnapshot,
  findingSource,
  incomingFinding,
} from '@papersnitch/contracts'
import { limitSource } from '@papersnitch/core'
import { z } from 'zod'
import { createDatabase } from '../../src/connection/database.ts'
import { queueSourcePaper } from '../../src/queries/findings/queue-source-paper.ts'

const batchSize = 3
const pageOfFindings = z.strictObject({
  items: z
    .array(
      z.strictObject({
        id: incomingFinding.shape.id,
        publishedAt: findingSnapshot.element.shape.publishedAt,
      }),
    )
    .max(batchSize),
  nextPage: z.int().positive(),
})

export async function refreshFindingSource(
  adapter,
  { refresh = false, snapshots = false, scheduled = false } = {},
) {
  const {
    id: source,
    name,
    methodology,
  } = findingSource.parse({
    id: adapter.id,
    name: adapter.name,
    methodology: adapter.methodology,
  })
  const db = createDatabase()
  let requests = 0
  try {
    const client = await db.$client.connect()
    async function read(path, allowWithdrawn = false) {
      await setTimeout(1500)
      if (++requests > batchSize + 1)
        throw Error('Source request budget exceeded')
      const address = new URL(path, adapter.origin)
      if (address.origin !== adapter.origin || address.protocol !== 'https:')
        throw Error('Source adapter requested an unapproved origin')
      const response = await globalThis.fetch(address, {
        redirect: 'error',
        signal: globalThis.AbortSignal.timeout(15000),
        headers: {
          'User-Agent':
            'PaperSnitch research index preview (github.com/TPotGroup/PaperSnitch)',
        },
      })
      // Only an explicit withdrawal can remove a finding from active results.
      if (allowWithdrawn && response.status === 410) return null
      if (allowWithdrawn && response.status === 404) return undefined
      if (response.status === 429 || response.status >= 500) {
        const retry = response.headers.get('retry-after') ?? ''
        const delay = /^\d+$/.test(retry)
          ? Number(retry) * 1000
          : Date.parse(retry) - Date.now()
        await client.query(
          "update finding_sources set retry_at = now() + $2::bigint * interval '1 millisecond' where id = $1",
          [
            source,
            Number.isSafeInteger(delay)
              ? Math.min(31536000000, Math.max(60000, delay))
              : 60000,
          ],
        )
      }
      if (!response.ok)
        throw Error(adapter.name + ' returned HTTP ' + response.status)
      const body = new globalThis.Response(
        limitSource(
          response.body,
          Number(response.headers.get('content-length')),
          8 * 1024 * 1024,
        ),
      )
      return adapter.parse ? body.text() : body.json()
    }

    async function save(id, createdAt, data) {
      if (data === undefined) {
        console.warn(
          'Missing detail for',
          source,
          id,
          'keeping any prior record',
        )
        await client.query(
          'update external_findings set checked_at = now() where source_id = $1 and id = $2',
          [source, id],
        )
        return false
      }
      if (!data) {
        await client.query(
          `
      update external_findings set withdrawn = true, checked_at = now(),
        prior_revisions = prior_revisions || jsonb_build_array(
          jsonb_build_object('title', title, 'revisedAt', revised_at, 'withdrawn', withdrawn))
      where source_id = $1 and id = $2 and not withdrawn
    `,
          [source, id],
        )
        await client.query(
          'update external_findings set checked_at = now() where source_id = $1 and id = $2',
          [source, id],
        )
        return true
      }
      assert.equal(data.id, id)
      const papers = new Map()
      for (const record of data.papers) {
        papers.set(
          record.doi ?? record.pmcid ?? record.pmid ?? record.title,
          record,
        )
      }
      await client.query(
        `
    insert into external_findings (source_id, id, url, title, published_at, revised_at, papers)
    values ($1, $2, $3, $4, $5, $6, $7::jsonb)
    on conflict (source_id, id) do update set
      title = excluded.title, url = excluded.url,
      published_at = coalesce(excluded.published_at, external_findings.published_at),
      revised_at = excluded.revised_at, papers = excluded.papers,
      withdrawn = false,
      prior_revisions = case when
      (external_findings.title, external_findings.revised_at, external_findings.papers, external_findings.withdrawn)
        is distinct from (excluded.title, excluded.revised_at, excluded.papers, false)
      then external_findings.prior_revisions || jsonb_build_array(
        jsonb_build_object('title', external_findings.title, 'revisedAt', external_findings.revised_at,
          'withdrawn', external_findings.withdrawn))
      else external_findings.prior_revisions end

  `,
        [
          source,
          id,
          data.url,
          data.title,
          createdAt ?? null,
          data.revisedAt ?? null,
          JSON.stringify([...papers.values()]),
        ],
      )
      if (!scheduled)
        for (const reference of papers.values())
          await queueSourcePaper(db, reference)
      await client.query(
        'update external_findings set checked_at = now() where source_id = $1 and id = $2',
        [source, id],
      )
      return true
    }

    try {
      const {
        rows: [lock],
      } = await client.query(
        'select pg_try_advisory_lock(hashtextextended($1, 100010)) as acquired',
        [adapter.origin ?? source],
      )
      if (!lock.acquired)
        throw Error(adapter.name + ' import is already running')
      await client.query(
        `
    insert into finding_sources (id, name, methodology) values ($1, $2, $3)
    on conflict (id) do nothing
  `,
        [source, name, methodology],
      )
      const {
        rows: [state],
      } = await client.query(
        'select name, methodology, next_page, retry_at, refreshed_at from finding_sources where id = $1',
        [source],
      )
      if (state.name !== name || state.methodology !== methodology)
        throw Error('This source ID already belongs to a different source')
      if (
        scheduled &&
        state.refreshed_at &&
        Date.now() - state.refreshed_at.getTime() <
          (adapter.parse ? 86400000 : 900000)
      )
        return
      if (state.retry_at && state.retry_at > new Date())
        throw Error(
          adapter.name +
            ' refresh paused until ' +
            state.retry_at.toISOString(),
        )
      const rows = adapter.parse
        ? findingSnapshot.parse(adapter.parse(await read(adapter.path)))
        : adapter.findings
      if (adapter.parse && !rows.length) throw Error('Empty source export')
      const entries = rows && new Map(rows.map((row) => [row.id, row]))
      async function store({ id, publishedAt }) {
        if (!entries) {
          const data = await adapter.get(id, read)
          return save(id, publishedAt, data && incomingFinding.parse(data))
        }
        const row = entries.get(id)
        if (!row && !adapter.parse)
          throw Error('The manifest is missing finding ' + id)
        return save(
          id,
          row?.publishedAt ?? publishedAt,
          row?.withdrawn ? null : row,
        )
      }
      let count = 0
      if (refresh) {
        const { rows: known } = await client.query(
          'select id, published_at as "publishedAt" from external_findings where source_id = $1 order by checked_at, id limit $2',
          [source, batchSize],
        )
        for (const item of known) if (await store(item)) count++
        console.log('Checked', count, adapter.name + ' findings')
      } else {
        const page = snapshots && rows ? 1 : state.next_page
        const start = (page - 1) * batchSize
        const end = snapshots && rows ? rows.length : start + batchSize
        const listing = rows
          ? {
              items: rows.slice(start, end),
              nextPage: end < rows.length ? page + 1 : 1,
            }
          : pageOfFindings.parse(await adapter.list(page, batchSize, read))
        for (const item of listing.items) if (await store(item)) count++
        if (listing.items.length && !count)
          throw Error('No finding details available')
        await client.query(
          'update finding_sources set next_page = $2 where id = $1',
          [source, listing.nextPage],
        )
        console.log(
          'Indexed',
          count,
          adapter.name + ' findings from page',
          page,
        )
      }
      await client.query(
        'update finding_sources set refreshed_at = now(), retry_at = null where id = $1',
        [source],
      )
    } finally {
      client.release(true)
    }
  } finally {
    await db.$client.end()
  }
}
