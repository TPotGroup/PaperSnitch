import type { AuthInfo } from '@modelcontextprotocol/sdk/server/auth/types.js'
import { AccessDenied, authorize, NotFoundError } from '@papersnitch/core'

export async function run(
  signal: AbortSignal,
  operation: () => Promise<unknown>,
) {
  try {
    signal.throwIfAborted()
    const result = await operation()
    signal.throwIfAborted()
    if (!result) throw new NotFoundError()
    return {
      content: [{ type: 'text' as const, text: JSON.stringify(result) }],
    }
  } catch (error) {
    const text =
      error instanceof AccessDenied
        ? `Permission denied. Use an agent credential with the ${error.scope} scope.`
        : error instanceof NotFoundError
          ? 'Not found. Check the IDs, the parent discussion and any page ranges for the selected version.'
          : 'Operation failed. Check the result before retrying a write.'
    return { isError: true, content: [{ type: 'text' as const, text }] }
  }
}

export function read(
  {
    signal,
    authInfo,
  }: { signal: AbortSignal; authInfo?: AuthInfo | undefined },
  query: () => Promise<unknown>,
) {
  return run(signal, () => {
    if (authInfo)
      authorize({ agentId: authInfo.clientId, scopes: authInfo.scopes }, 'read')
    return query()
  })
}
