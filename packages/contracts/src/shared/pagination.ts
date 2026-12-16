import { z } from 'zod'
import { positiveDecimal } from './query.ts'

export const cursor = z.string().trim().min(1)
export const limit = z
  .union([z.number(), positiveDecimal])
  .pipe(z.int().min(1).max(100))
  .default(20)

export const pagination = { limit, cursor: cursor.optional() }
export const nextCursor = cursor.optional()
