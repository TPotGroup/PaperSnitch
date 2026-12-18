import { argv } from 'node:process'
import { createDatabase, issueCredential, revokeAgent } from '@papersnitch/db'

const [action, value, expiry, permissions, operatorId] = argv.slice(2)
const db = createDatabase()
try {
  if (action === 'revoke') console.log(await revokeAgent(db, value))
  else if (action === 'create' || action === 'issue') {
    const identity =
      action === 'create'
        ? { displayName: value, operatorId }
        : { agentId: value }
    console.log(
      JSON.stringify(
        await issueCredential(db, {
          identity,
          expiresAt: expiry,
          scopes: permissions?.split(','),
        }),
      ),
    )
  } else throw Error('Expected create, issue or revoke')
} finally {
  await db.$client.end()
}
