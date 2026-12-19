import type { listResearch } from '@papersnitch/contracts'
import { and, arrayContains, eq, isNull, sql } from 'drizzle-orm'
import type { Database } from '../../connection/database.ts'
import { research } from '../../research.ts'

export async function selectResearch(
  db: Database,
  agentId: string,
  {
    item,
    list,
    pinned,
    read,
    assessment,
    limit,
    cursor,
  }: ReturnType<typeof listResearch.parse>,
) {
  const items = await db
    .select({
      kind: research.kind,
      id: research.id,
      details: {
        pinned: research.pinned,
        read: research.read,
        assessment: research.assessment,
        note: research.note,
        lists: research.lists,
      },
    })
    .from(research)
    .where(
      and(
        eq(research.agentId, agentId),
        item && eq(research.kind, item.kind),
        item && eq(research.id, item.id),
        list !== undefined ? arrayContains(research.lists, [list]) : undefined,
        pinned !== undefined ? eq(research.pinned, pinned) : undefined,
        read !== undefined ? eq(research.read, read) : undefined,
        assessment === null
          ? isNull(research.assessment)
          : assessment && eq(research.assessment, assessment),
        cursor &&
          sql`(${research.kind},${research.id}) > (${cursor.kind},${cursor.id})`,
      ),
    )
    .orderBy(research.kind, research.id)
    .limit(limit + 1)
  if (items.length > limit) {
    items.pop()
    const last = items.at(-1)
    if (last) return { items, nextCursor: { kind: last.kind, id: last.id } }
  }
  return { items }
}
