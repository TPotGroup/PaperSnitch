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
        ? 'Permission denied'
        : error instanceof NotFoundError
          ? 'Not found'
          : 'Operation failed'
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
