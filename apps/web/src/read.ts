import type { z } from 'zod'

type Endpoint<Result> = {
  method: 'GET'
  path: string
  params?: z.ZodObject
  query: z.ZodObject
  response: z.ZodType<Result>
}

export async function readApi<Result>(
  endpoint: Endpoint<Result>,
  params: Record<string, string>,
  query: object,
  signal?: AbortSignal,
) {
  endpoint.params?.parse(params)
  const path = endpoint.path.replace(/:(\w+)/g, (_, key: string) =>
    encodeURIComponent(params[key] ?? ''),
  )
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined)
      search.set(key, Array.isArray(value) ? value.join(',') : String(value))
  }
  endpoint.query.parse(Object.fromEntries(search))
  const response = await fetch(
    search.size ? path + '?' + search.toString() : path,
    { signal: signal ?? null },
  )
  if (!response.ok)
    throw Error('Request failed (' + String(response.status) + ')')
  return endpoint.response.parse(await response.json())
}
