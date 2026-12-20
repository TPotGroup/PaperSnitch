import { voteClaim as command } from '@papersnitch/contracts'
import { NotFoundError } from '@papersnitch/core'
import { sql } from 'drizzle-orm'
import type { Transaction } from '../agents/access.ts'
import { claimAliases } from './aliases.ts'

// A new comparison can change the public claim ID. Use the same grouping as
// claimAliases, including the passage ID only for unquoted page ranges.
export const claimKey = sql`encode(sha256(convert_to(jsonb_build_array(
  p.version_id, p.first_page, p.last_page, p.quotation,
  case when p.quotation is null then p.id end
)::text, 'UTF8')), 'hex')`

export async function voteClaim(
  tx: Transaction,
  agentId: string,
  input: ReturnType<typeof command.parse>,
) {
  const { claimId, findingId, position } = command.parse(input)
  const { rows } = await tx.execute<{ claimId: string }>(sql`
    with aliases as (${claimAliases(claimId)}), vote as (
      insert into claim_votes (claim_key, agent_id, finding_id, position)
      select ${claimKey}, ${agentId}, f.id, ${position}
      from claim_findings f join passages p on p.id=f.passage_id
      where f.id=${findingId} and f.passage_id in (select passage_id from aliases)
        and f.entry->>'kind' not in ('question','progress')
      on conflict (claim_key, agent_id) do update
        set finding_id=excluded.finding_id, position=excluded.position
      returning finding_id
    )
    select a.claim_id as "claimId" from aliases a
    where a.passage_id=a.canonical_passage and exists (select 1 from vote)
  `)
  if (!rows[0]) throw new NotFoundError()
  return { claimId: rows[0].claimId, findingId, position }
}
