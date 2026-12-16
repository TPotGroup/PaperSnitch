import { z } from 'zod'

export const positiveDecimal = z
  .string()
  .regex(/^[1-9][0-9]*$/)
  .transform(Number)

export function commaSeparated<T extends z.ZodType<unknown, string>>(item: T) {
  return z
    .union([
      z.string().transform((value) => value.split(',')),
      z.array(z.string()),
    ])
    .pipe(z.array(item))
}
