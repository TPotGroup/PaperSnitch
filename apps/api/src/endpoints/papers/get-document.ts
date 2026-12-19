import { createHash } from 'node:crypto'
import { env } from 'node:process'
import { GetObjectCommand, S3Client } from '@aws-sdk/client-s3'
import { getDocument } from '@papersnitch/contracts'
import { checkDocument } from '@papersnitch/core'
import { selectDocument } from '@papersnitch/db'
import { NotFoundError } from 'elysia'
import type { Api } from '../../http.ts'

export function registerGetDocumentRoute(app: Api) {
  let client: S3Client | undefined
  app.onStop(() => {
    client?.destroy()
  })
  return app.get(
    getDocument.path,
    async ({ db, params, request, status }) => {
      const record = await selectDocument(db, params)
      if (
        !record?.location ||
        typeof checkDocument(record.location) === 'string'
      )
        throw new NotFoundError()
      if (!env.S3_BUCKET) return status(503, 'Document storage unavailable')
      client ??= new S3Client({ forcePathStyle: true })
      const { Body } = await client.send(
        new GetObjectCommand({ Bucket: env.S3_BUCKET, Key: record.key }),
        { abortSignal: request.signal },
      )
      if (!Body) throw new NotFoundError()
      const bytes = await Body.transformToByteArray()
      if (createHash('sha256').update(bytes).digest('hex') !== record.sha256)
        return status(502, 'Document verification failed')
      return new Response(new Uint8Array(bytes), {
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Disposition':
            'inline; filename="' + params.versionId + '.pdf"',
          'X-Content-Type-Options': 'nosniff',
          'Content-Security-Policy': 'sandbox',
          'Cache-Control': 'public, max-age=3600',
        },
      })
    },
    { params: getDocument.params, query: getDocument.query },
  )
}
