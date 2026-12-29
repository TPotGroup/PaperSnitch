import { createHash } from 'node:crypto'
import { createRequest, type SignInProvider } from '@papersnitch/contracts'
import { importOne, NotFoundError } from '@papersnitch/core'
import { and, eq, sql } from 'drizzle-orm'
import type { Database } from '../../connection/database.ts'
import { pages, paperIdentifiers, papers, paperVersions } from '../../paper.ts'
import { operatorRequests, requests } from '../../request.ts'
import { trackedOwner } from '../accounts/tracked-requests.ts'
import type { Transaction } from '../agents/access.ts'
import { submitImport } from '../imports/propose-paper.ts'
import { selectRequest } from './get-request.ts'

async function resolveReference(
  tx: Transaction,
  ref: string,
  channel: 'web' | 'mcp',
) {
  const scheme = ref.startsWith('PMC') ? 'pmcid' : 'doi'
  const [known] = await tx
    .select({ paperId: paperIdentifiers.paperId })
    .from(paperIdentifiers)
    .where(
      and(
        eq(paperIdentifiers.scheme, scheme),
        eq(paperIdentifiers.normalizedId, ref),
      ),
    )
  if (known) return known
  const { jobId } = await importOne({ ref }, channel, submitImport(tx))
  return { jobId }
}

type Input = ReturnType<typeof createRequest.body.parse>

async function verifySource(
  tx: Transaction,
  paperId: string,
  passage: Input['passage'],
) {
  if (!passage) {
    const [paper] = await tx
      .select({ id: papers.id })
      .from(papers)
      .where(eq(papers.id, paperId))
    if (!paper) throw new NotFoundError()
    return
  }
  const { versionId, page, excerpt, quotation } = passage
  const [source] = await tx
    .select({ body: pages.body })
    .from(pages)
    .innerJoin(paperVersions, eq(paperVersions.id, pages.versionId))
    .where(
      and(
        eq(paperVersions.paperId, paperId),
        eq(pages.versionId, versionId),
        eq(pages.pageNo, page),
      ),
    )
  if (
    !source ||
    (excerpt &&
      (excerpt[1] > source.body.length ||
        source.body.slice(...excerpt) !== quotation))
  )
    throw new NotFoundError()
}

export async function submitRequest(
  tx: Transaction,
  input: Input,
  authorId?: string,
) {
  const data = createRequest.body.parse(input)
  const { ref, paperId, passage, question } = data
  const fingerprint = createHash('sha256')
    .update(JSON.stringify([authorId, data]))
    .digest('hex')
  // Use the same identifier lock as publishImport while deciding whether to queue a job.
  const key = ref
    ? (ref.startsWith('PMC') ? 'pmcid:' : 'doi:') + ref
    : fingerprint
  await tx.execute(
    sql`select pg_advisory_xact_lock(hashtextextended(${key},1))`,
  )
  let [row] = await tx
    .select({ requestId: requests.id })
    .from(requests)
    .where(eq(requests.fingerprint, fingerprint))
  if (!row) {
    if (paperId) await verifySource(tx, paperId, passage)
    const target = ref
      ? await resolveReference(tx, ref, authorId ? 'mcp' : 'web')
      : { paperId }
    const [created] = await tx
      .insert(requests)
      .values({
        fingerprint,
        question,
        authorId,
        ref,
        ...target,
        versionId: passage?.versionId,
        page: passage?.page,
        quotation: passage?.quotation,
        excerptStart: passage?.excerpt?.[0],
        excerptEnd: passage?.excerpt?.[1],
      })
      .returning({ requestId: requests.id })
    row = created
  }
  if (!row) throw Error('Missing request')
  const result = await selectRequest(tx, row)
  if (!result) throw Error('Missing request')
  return result
}

export function submitWebRequest(
  db: Database,
  input: Input,
  digest = '',
  providers: SignInProvider[] = [],
) {
  return db.transaction(async (tx) => {
    const result = await submitRequest(tx, input)
    if (digest && providers.length) {
      const [owner] = await trackedOwner(tx, digest, providers)
      if (owner)
        await tx
          .insert(operatorRequests)
          .values({
            operatorId: owner.id,
            requestId: result.requestId,
          })
          .onConflictDoNothing()
    }
    return result
  })
}
