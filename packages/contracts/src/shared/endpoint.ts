import type { z } from 'zod'

type PathKeys<Path extends string> =
  Path extends `${string}:${infer Key}/${infer Rest}`
    ? Key | PathKeys<Rest>
    : Path extends `${string}:${infer Key}`
      ? Key
      : never

type Schemas = {
  params?: z.ZodObject
  query?: z.ZodObject
  response: z.ZodType
}

type Keys<S extends Schemas> = S extends { params: infer P extends z.ZodObject }
  ? keyof z.output<P>
  : never

type InvalidKeys<Path extends string, S extends Schemas, Allowed> =
  | Exclude<Keys<S>, PathKeys<Path>>
  | Exclude<PathKeys<Path>, Keys<S>>
  | Exclude<keyof S, keyof Allowed>

type WithBody = Schemas & { body?: z.ZodType }

function defineMethod<const Method extends string>(method: Method) {
  type Allowed = Method extends 'GET' | 'HEAD' ? Schemas : WithBody
  return function defineEndpoint<
    const Path extends `/api/${string}`,
    const S extends Allowed,
  >(
    path: Path,
    schemas: S &
      (InvalidKeys<Path, S, Allowed> extends never ? unknown : never),
  ) {
    return { method, path, ...schemas } as const
  }
}

export const defineGet = defineMethod('GET')
export const definePost = defineMethod('POST')
export const definePut = defineMethod('PUT')
export const definePatch = defineMethod('PATCH')
export const defineDelete = defineMethod('DELETE')
export const defineHead = defineMethod('HEAD')
export const defineOptions = defineMethod('OPTIONS')
