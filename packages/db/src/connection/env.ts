import { env } from 'node:process'
import { z } from 'zod'

const environment = z.object({
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/, hostname: /.+/ }),
})

export function databaseEnv(source = env) {
  return environment.parse(source)
}
