import { randomUUID } from 'node:crypto'
import { csvReferences, queueCsvRow } from '@papersnitch/core'
import { and, eq } from 'drizzle-orm'
import { z } from 'zod'
import type { Database } from '../../connection/database.ts'
import { csvRows, importJobs as jobs } from '../../import.ts'
import { submitImport } from './propose-paper.ts'

export async function selectCsvBatch(
  db: Pick<Database, 'select'>,
  id: unknown,
) {
  const batchId = z.uuid().parse(id)
  const rows = await db
    .select({
      row: csvRows.rowNumber,
      ref: jobs.normalizedRef,
      jobId: csvRows.jobId,
      state: jobs.state,
      reason: jobs.reason,
      paperId: jobs.paperId,
    })
    .from(csvRows)
    .leftJoin(jobs, eq(csvRows.jobId, jobs.id))
    .where(eq(csvRows.batchId, batchId))
    .orderBy(csvRows.rowNumber)
  if (!rows.length) throw Error('Unknown CSV batch')
  return {
    batchId,
    rows: rows.map((row) =>
      row.jobId
        ? row
        : {
            ...row,
            state: 'rejected' as const,
            reason: 'invalid-reference',
          },
    ),
  }
}

export async function queueCsv(db: Database, source: string, retry?: string) {
  const refs = csvReferences(source)
  const batchId = retry === undefined ? randomUUID() : z.uuid().parse(retry)
  return db.transaction(async (tx) => {
    if (retry) {
      await tx
        .select({ row: csvRows.rowNumber })
        .from(csvRows)
        .where(eq(csvRows.batchId, batchId))
        .orderBy(csvRows.rowNumber)
        .for('update')
    }
    const prior = retry ? (await selectCsvBatch(tx, batchId)).rows : undefined
    if (prior && prior.length !== refs.length)
      throw Error('CSV row count changed')
    const submit = submitImport(tx)
    for (const [index, input] of refs.entries()) {
      const rowNumber = index + 1
      const receipt = await queueCsvRow(input, prior?.[index], submit)
      if (!prior) {
        await tx
          .insert(csvRows)
          .values({ batchId, rowNumber, jobId: receipt?.jobId ?? null })
      } else if (receipt) {
        await tx
          .update(csvRows)
          .set({ jobId: receipt.jobId })
          .where(
            and(eq(csvRows.batchId, batchId), eq(csvRows.rowNumber, rowNumber)),
          )
      }
    }
    return selectCsvBatch(tx, batchId)
  })
}
