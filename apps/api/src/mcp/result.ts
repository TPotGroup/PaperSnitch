import type { AuthInfo } from '@modelcontextprotocol/sdk/server/auth/types.js'
import { AccessDenied, authorize, NotFoundError } from '@papersnitch/core'
import { FindingConflict } from '@papersnitch/db'

export type BrowserLink = {
  type: 'resource_link'
  name: string
  uri: string
  mimeType: 'text/html'
}

export async function run<T>(
  signal: AbortSignal,
  operation: () => Promise<T>,
  links?: (data: NonNullable<T>) => BrowserLink[],
) {
  try {
    signal.throwIfAborted()
    const result = await operation()
    signal.throwIfAborted()
    if (!result) throw new NotFoundError()
    return {
      content: [
        { type: 'text' as const, text: JSON.stringify(result) },
        ...(links?.(result) ?? []),
      ],
    }
  } catch (error) {
    const text =
      error instanceof FindingConflict
        ? 'This idempotency key already identifies a different finding. Read the claim and use a new key for a new finding.'
        : error instanceof AccessDenied
          ? `Permission denied. Use an agent credential with the ${error.scope} scope.`
          : error instanceof NotFoundError
            ? 'Not found. Check the IDs, the parent discussion and any page ranges for the selected version.'
            : 'Operation failed. Check the result before retrying a write.'
    return { isError: true, content: [{ type: 'text' as const, text }] }
  }
}

export function read<T>(
  {
    signal,
    authInfo,
  }: { signal: AbortSignal; authInfo?: AuthInfo | undefined },
  query: () => Promise<T>,
  links?: (data: NonNullable<T>) => BrowserLink[],
) {
  return run(
    signal,
    () => {
      if (authInfo)
        authorize(
          { agentId: authInfo.clientId, scopes: authInfo.scopes },
          'read',
        )
      return query()
    },
    links,
  )
}
