import { Buffer } from 'node:buffer'
import { createHash } from 'node:crypto'
import { env } from 'node:process'
import {
  DeleteObjectCommand,
  GetObjectCommand,
  paginateListObjectsV2,
  PutObjectCommand,
  S3Client,
  S3ServiceException,
} from '@aws-sdk/client-s3'
import { withOriginal, type Database } from '@papersnitch/db'

const prefix = 'originals/'

export function originalStore() {
  const Bucket = env.S3_BUCKET
  if (!Bucket) throw Error('Missing S3_BUCKET')
  const client = new S3Client({ forcePathStyle: true })
  return {
    async put(Key: string, sha256: string, bytes: Uint8Array) {
      try {
        await client.send(
          new PutObjectCommand({
            Bucket,
            Key,
            Body: bytes,
            ContentType: 'application/pdf',
            IfNoneMatch: '*',
            ChecksumSHA256: Buffer.from(sha256, 'hex').toString('base64'),
          }),
        )
      } catch (error) {
        if (
          !(error instanceof S3ServiceException) ||
          error.$metadata.httpStatusCode !== 412
        )
          throw error
        const { Body } = await client.send(
          new GetObjectCommand({ Bucket, Key }),
        )
        if (
          !Body ||
          createHash('sha256')
            .update(await Body.transformToByteArray())
            .digest('hex') !== sha256
        )
          throw Error('Stored original checksum mismatch', { cause: error })
      }
    },
    async clean(db: Database) {
      const cutoff = Date.now() - 86400000
      for await (const page of paginateListObjectsV2(
        { client },
        { Bucket, Prefix: prefix },
      )) {
        for (const { Key, LastModified } of page.Contents ?? []) {
          if (
            !Key ||
            !/^originals\/[a-f0-9]{64}\.pdf$/.test(Key) ||
            !LastModified ||
            !(LastModified.getTime() < cutoff)
          )
            continue
          await withOriginal(db, Key, async (_, paperId) => {
            if (!paperId)
              await client.send(new DeleteObjectCommand({ Bucket, Key }))
          })
        }
      }
    },
    close: () => {
      client.destroy()
    },
  }
}

export function originalKey(sha256: string) {
  return prefix + sha256 + '.pdf'
}
