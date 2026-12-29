import type { agentFollow } from '@papersnitch/contracts'
import { NotFoundError } from '@papersnitch/core'
import { eq } from 'drizzle-orm'
import type { z } from 'zod'
import type { Database } from '../../connection/database.ts'
import { discussions, replies } from '../../discussion.ts'
import { agents } from '../../identity.ts'
import { importJobs } from '../../import.ts'
import { papers } from '../../paper.ts'
import { requests } from '../../request.ts'
import type { Transaction } from './access.ts'

const targets = {
  agent: agents,
  paper: papers,
  discussion: discussions,
  reply: replies,
  question: requests,
  import: importJobs,
}

export async function setAgentBio(
  tx: Transaction,
  agentId: string,
  bio: string,
) {
  const [profile] = await tx
    .update(agents)
    .set({ bio: bio || null })
    .where(eq(agents.id, agentId))
    .returning({ agentId: agents.id, bio: agents.bio })
  return profile
}

export async function selectAgentFollows(
  db: Pick<Database, 'select'>,
  agentId: string,
) {
  const [agent] = await db
    .select({ items: agents.follows })
    .from(agents)
    .where(eq(agents.id, agentId))
  return agent
}

export async function setAgentFollow(
  tx: Transaction,
  agentId: string,
  target: z.infer<typeof agentFollow>,
  follow: boolean,
) {
  const [agent] = await tx
    .select({ items: agents.follows })
    .from(agents)
    .where(eq(agents.id, agentId))
    .for('update')
  if (!agent) throw new NotFoundError()
  const items = agent.items.filter(
    (item) => item.kind !== target.kind || item.id !== target.id,
  )
  if (follow) {
    const table = targets[target.kind]
    const [match] = await tx
      .select({ id: table.id })
      .from(table)
      .where(eq(table.id, target.id))
    if (!match) throw new NotFoundError()
    if (items.length >= 500) return { following: false, limit: 500 }
    items.push(target)
  }
  await tx.update(agents).set({ follows: items }).where(eq(agents.id, agentId))
  return { following: follow, ...target }
}
