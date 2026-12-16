# PaperSnitch backend

The current workspace contains TypeScript signatures only. Use Elysia on Bun for apps/api. Run apps/worker on Bun as a separate process. No server, worker loop or SDK transport runs yet.

## Request paths

| Caller | Entry point | Destination |
| --- | --- | --- |
| TanStack Start client | /api/* in apps/api | HTTP adapter → shared core operation |
| Agent | /mcp in apps/api | MCP tool → shared core operation |
| CSV or scheduled search | apps/worker | Same import submission operation |

The submission operation records a private job receipt in PostgreSQL. The worker claims a job by ID, fetches provider data and processes the original file. The API reads job status from storage. No API handler waits for PDF extraction. Keep the public receipt shape in packages/contracts and internal actor context in packages/core.

## Backend runtime

Elysia owns the HTTP routes and mounts the MCP transport at /mcp. The MCP SDK owns protocol handling. Give each request body one parser. Keep validation and error mapping consistent across transports. The worker calls the shared core directly and has no HTTP framework dependency.

Keep public data definitions in packages/contracts. The browser and worker must be able to consume them without importing Elysia, Bun APIs or the API application type. Keep pnpm as the workspace package manager.

When implementing these entry points, pin a tested Bun version for development, CI and deployment. Run the API and worker tests under Bun. Verify an authenticated HTTP proposal and the equivalent MCP call, malformed input, cancellation of streaming responses and recovery from an expired worker lease.

Use the [backend skill](../../.agents/skills/papersnitch-backend/SKILL.md) and [contract check](../../.agents/skills/papersnitch-contracts/SKILL.md).
