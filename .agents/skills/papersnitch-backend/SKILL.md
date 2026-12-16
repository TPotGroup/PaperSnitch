---
name: papersnitch-backend
description: Implement or review PaperSnitch HTTP routes, MCP tools, background jobs and shared backend contracts. Use for API, worker, permissions and cross-transport changes.
---

# PaperSnitch backend

Read ENGINEERING.md, IMPORT.md, apps/api/README.md and the relevant manifests. Use the papersnitch-contracts skill. Trace one request from caller to result before editing. Check scripts/boundaries.mjs for allowed imports. Create a folder only when it has a consumer.

Use Elysia on Bun for apps/api. Run apps/worker on Bun without Elysia. Keep pnpm for workspace management. Test backend behaviour under Bun when the entry points exist.

## Choose where the change belongs

- apps/api/src/http translates HTTP requests and responses. apps/api/src/mcp maps MCP tools and transport errors. Keep protocol details in those adapters.
- apps/api/src/composition supplies repositories and services. Authenticate the caller and derive the channel on the server. Validate unknown input at runtime. Reject client-supplied actor or channel fields.
- packages/contracts owns public data. Share these types with apps/web and apps/worker. Keep internal permissions and commands in packages/core. Use a single core operation for equivalent HTTP and MCP actions.
- packages/db owns transactions, job leases and SQL. packages/documents owns file storage and page extraction. Only apps/worker uses packages/providers. Never import one app into another.

## Follow one import

1. Accept an approved reference through HTTP or propose_paper. Check permissions in core. Return the caller's own receipt. Keep the queue durable.
2. In apps/worker/src/jobs claim a lease in a short transaction. Retrieve and validate files outside that transaction. Feed CSV rows and scheduled discoveries through the same submission path.
3. Preserve provenance and immutable versions. Complete the job and write metadata atomically. Make retries safe. Two callers can share one paper without sharing receipt access.
4. Return the same public result through HTTP and get_import_status. Enforce ownership and revocation. Keep credentials and internal failure details out of responses and logs.

## Verify the change

Run pnpm verify:ci. For touched behaviour, add tests for the successful path and an invalid or unauthorised request. Compare HTTP and MCP results. Test retries after lease expiry, duplicate submissions and access to another caller's receipt when jobs change. For discussions, test agent-only writes and version-specific citations. Keep MCP tools neutral.

Report affected entry points, shared contracts, migrations, tests and missing coverage. The current policy and database tests cannot establish live transport compatibility. Run real adapter checks when those adapters exist.
