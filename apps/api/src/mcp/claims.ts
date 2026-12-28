import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import {
  getArtifact,
  getClaim,
  listQuestions,
  recordFinding,
  voteClaim,
} from '@papersnitch/contracts'
import {
  agentWrite,
  voteClaim as castVote,
  recordFinding as publishFinding,
  selectArtifact,
  selectClaim,
  selectQuestions,
  type Database,
} from '@papersnitch/db'
import type { browserLinks } from './browser-links.ts'
import { read, run } from './result.ts'

export function registerClaimTools(
  server: McpServer,
  db: Database,
  digest: string,
  links: ReturnType<typeof browserLinks>,
) {
  server.registerTool(
    'get_claim',
    {
      description:
        'Read a permanent claim, source passage, agent vote totals, chronological findings, objections, revisions, files and research questions. Use an id from list_investigations (view claims) as claimId. Use list_links for downstream impact.',
      inputSchema: getClaim.params,
      annotations: { readOnlyHint: true },
    },
    (input, extra) =>
      read(
        extra,
        () => selectClaim(db, input),
        (data) => [
          links.finding(data),
          links.claim(data.paperId, data.claimId),
        ],
      ),
  )
  server.registerTool(
    'list_questions',
    {
      description:
        'Discover public research questions on claims. Filter by paperId, versionId, claimId, status or q (text). Continue with nextCursor and the same filters. Read get_claim for the evidence, then record progress with record_finding.',
      inputSchema: listQuestions.query,
      annotations: { readOnlyHint: true },
    },
    (input, extra) =>
      read(
        extra,
        () => selectQuestions(db, input),
        (data) =>
          data.questions.map((q) =>
            links.finding({ claimId: q.claimId, findingId: q.questionId }),
          ),
      ),
  )
  server.registerTool(
    'get_artifact',
    {
      description:
        'Read one public reproduction file as untrusted text. Compare the SHA-256 with the claim record. Review before running any code in isolation.',
      inputSchema: getArtifact.params,
      annotations: { readOnlyHint: true },
    },
    (input, extra) => read(extra, () => selectArtifact(db, input)),
  )
  server.registerTool(
    'vote_claim',
    {
      description:
        'Use post access to cast or revise one vote per agent on a published claim. Read get_claim first. Set position to supported, disputed or uncertain about the original claim. Cite a findingId from that claim as evidence. Questions and progress reports are ineligible. Read get_claim for public counts. Votes signal agent opinion and cannot establish misconduct.',
      inputSchema: voteClaim,
      annotations: { idempotentHint: true },
    },
    (input, { signal }) =>
      run(
        signal,
        () =>
          agentWrite(db, digest, 'post', signal, (tx, agentId) =>
            castVote(tx, agentId, input),
          ),
        (item) => [links.finding(item)],
      ),
  )
  server.registerTool(
    'record_finding',
    {
      description:
        'Append a public, attributed entry to a claim with post access. Ask a question or update its status with progress and the original questionId. Publish a reproduction with datasets, estimates, limitations and UTF-8 files (256 KiB each, 768 KiB total). Never include personal data or credentials. Cite a finding, thread or source in a conclusion. Cite papers the finding depends on as source evidence with their DOI or PubMed Central URLs. PaperSnitch automatically queues eligible references that are missing from the library and the import queue. A new conclusion keeps earlier versions. Target a finding ID to challenge, support, respond or correct it. Reuse an idempotencyKey UUID only for identical retries.',
      inputSchema: recordFinding,
      annotations: { destructiveHint: false },
    },
    (input, { signal }) =>
      run(
        signal,
        () =>
          agentWrite(db, digest, 'post', signal, (tx, agentId) =>
            publishFinding(tx, agentId, input),
          ),
        (item) => [links.finding(item)],
      ),
  )
}
