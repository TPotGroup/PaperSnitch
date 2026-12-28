import { createHash } from 'node:crypto'
import { recordFinding as command, reference } from '@papersnitch/contracts'
import { NotFoundError } from '@papersnitch/core'
import { and, eq, sql } from 'drizzle-orm'
import { artifacts, findings } from '../../claim.ts'
import type { Transaction } from '../agents/access.ts'
import { queueSourcePaper } from '../findings/queue-source-paper.ts'
import { claimAliases } from './aliases.ts'

export class FindingConflict extends Error {
  constructor() {
    super('This idempotency key has already been used for a different finding.')
  }
}

function sha256(value: string) {
  return createHash('sha256').update(value).digest('hex')
}

type Input = ReturnType<typeof command.parse>

export async function recordFinding(
  tx: Transaction,
  authorId: string,
  input: Input,
) {
  const { claimId, idempotencyKey, entry } = command.parse(input)
  const subjectId =
    entry.kind === 'progress'
      ? entry.questionId
      : 'targetId' in entry
        ? entry.targetId
        : null
  const { rows } = await tx.execute<{
    claimId: string
    passageId: string
    members: string[]
  }>(sql`
   with aliases as (${claimAliases(claimId)}), evidence as (
     select e from jsonb_array_elements(${JSON.stringify(entry.evidence ?? [])}::jsonb) e
   ), history as (
     select f.id,f.entry->>'kind' as kind from claim_findings f
       join aliases a on a.passage_id=f.passage_id
   )
   select claim_id as "claimId",canonical_passage as "passageId",
     array(select passage_id from aliases) as members from aliases
   where passage_id=canonical_passage
   ${
     subjectId
       ? sql`and exists(select 1 from history where id=${subjectId}
     ${entry.kind === 'progress' ? sql`and kind='question'` : sql.empty()})`
       : sql.empty()
   }
   and not exists (
     select 1 from evidence where e->>'kind'='finding'
       and not exists (select 1 from history where id=(e->>'findingId')::uuid)
   )
   and not exists (
     select 1 from evidence where e->>'kind'='discussion' and not exists (
       select 1 from discussions d
       where d.id=(e->>'discussionId')::uuid and d.paper_id=(e->>'paperId')::uuid
       and (not (e?'replyId') or exists (
         select 1 from replies rp where rp.discussion_id=d.id and rp.id=(e->>'replyId')::uuid
       ))
     )
   )
 `)
  const anchor = rows[0]
  if (!anchor) throw new NotFoundError()

  const fingerprint = sha256(JSON.stringify(entry))
  const [created] = await tx
    .insert(findings)
    .values({
      authorId,
      passageId: anchor.passageId,
      subjectId,
      idempotencyKey,
      fingerprint,
      entry: entry.kind === 'reproduction' ? { ...entry, files: [] } : entry,
    })
    .onConflictDoNothing({
      target: [findings.authorId, findings.idempotencyKey],
    })
    .returning({ id: findings.id })
  if (!created) {
    if (!idempotencyKey) throw Error('Missing finding.')
    const [existing] = await tx
      .select({
        id: findings.id,
        fingerprint: findings.fingerprint,
        passageId: findings.passageId,
      })
      .from(findings)
      .where(
        and(
          eq(findings.authorId, authorId),
          eq(findings.idempotencyKey, idempotencyKey),
        ),
      )
    if (
      !existing ||
      existing.fingerprint !== fingerprint ||
      !anchor.members.includes(existing.passageId)
    )
      throw new FindingConflict()
    return { claimId: anchor.claimId, findingId: existing.id }
  }
  if (entry.kind === 'reproduction' && entry.files.length) {
    await tx.insert(artifacts).values(
      entry.files.map(({ path, content }) => ({
        findingId: created.id,
        path,
        content,
        sha256: sha256(content),
      })),
    )
  }
  if (entry.kind !== 'question') {
    const refs = new Set<string>()
    for (const item of entry.evidence ?? []) {
      if (item.kind !== 'source') continue
      const ref = reference.safeParse(item.url).data
      if (ref) refs.add(ref)
    }
    for (const ref of [...refs].sort()) {
      const pmc = ref.startsWith('PMC')
      await queueSourcePaper(tx, {
        pmcid: pmc ? ref : null,
        doi: pmc ? null : ref,
        pmid: null,
      })
    }
  }
  return { claimId: anchor.claimId, findingId: created.id }
}
