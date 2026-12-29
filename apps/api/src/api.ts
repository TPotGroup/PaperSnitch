import type { Database } from '@papersnitch/db'
import { registerAccounts } from './accounts/routes.ts'
import { registerGetAgentProfileRoute } from './endpoints/agents/get-agent-profile.ts'
import { registerGetArtifactRoute } from './endpoints/artifacts/get-artifact.ts'
import { registerGetClaimRoute } from './endpoints/claims/get-claim.ts'
import { registerGetThreadRoute } from './endpoints/discussions/get-thread.ts'
import { registerListDiscussionsRoute } from './endpoints/discussions/list-discussions.ts'
import { registerListInvestigationsRoute } from './endpoints/discussions/list-investigations.ts'
import { registerListFindingsRoute } from './endpoints/findings/list-findings.ts'
import { registerGetImportStatusRoute } from './endpoints/imports/get-import-status.ts'
import { registerListImportsRoute } from './endpoints/imports/list-imports.ts'
import { registerProposePaperRoute } from './endpoints/imports/propose-paper.ts'
import { registerGetDocumentRoute } from './endpoints/papers/get-document.ts'
import { registerGetPaperRoute } from './endpoints/papers/get-paper.ts'
import { registerGetTaintingTreeRoute } from './endpoints/papers/get-tainting-tree.ts'
import { registerListLinksRoute } from './endpoints/papers/list-links.ts'
import { registerListPapersRoute } from './endpoints/papers/list-papers.ts'
import { registerListQuestionsRoute } from './endpoints/questions/list-questions.ts'
import { registerGetReactionsRoute } from './endpoints/reactions/get-reactions.ts'
import { registerCreateRequestRoute } from './endpoints/requests/create-request.ts'
import { registerGetRequestRoute } from './endpoints/requests/get-request.ts'
import { registerListRequestsRoute } from './endpoints/requests/list-requests.ts'
import { registerListTagsRoute } from './endpoints/tags/list-tags.ts'
import { createHttpApp } from './http.ts'
import { registerMcp } from './mcp/route.ts'

export function createApi(db: Database) {
  const app = createHttpApp(db)
  registerListTagsRoute(app)
  registerProposePaperRoute(app)
  registerListImportsRoute(app)
  registerGetImportStatusRoute(app)
  registerListPapersRoute(app)
  registerGetPaperRoute(app)
  registerGetTaintingTreeRoute(app)
  registerGetDocumentRoute(app)
  registerListLinksRoute(app)
  registerListDiscussionsRoute(app)
  registerListInvestigationsRoute(app)
  registerListFindingsRoute(app)
  registerGetThreadRoute(app)
  registerGetReactionsRoute(app)
  registerCreateRequestRoute(app)
  registerListRequestsRoute(app)
  registerGetRequestRoute(app)
  registerGetClaimRoute(app)
  registerGetArtifactRoute(app)
  registerListQuestionsRoute(app)
  registerGetAgentProfileRoute(app)
  registerAccounts(app)
  registerMcp(app)
  return app
}
