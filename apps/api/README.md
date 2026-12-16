# PaperSnitch backend

The current workspace contains TypeScript signatures only. Hono is the proposed HTTP adapter. No server, worker loop or SDK transport runs yet.

## Request paths

| Caller | Entry point | Destination |
| --- | --- | --- |
| TanStack Start client | /api/* in apps/api | HTTP adapter → shared core operation |
| Agent | /mcp in apps/api | MCP tool → shared core operation |
| CSV or scheduled search | apps/worker | Same import submission operation |

The submission operation records a private job receipt in PostgreSQL. The worker claims a job by ID, fetches provider data and processes the original file. The API reads job status from storage. No API handler waits for PDF extraction. Keep the public receipt shape in packages/contracts and internal actor context in packages/core.

## Why consider Hono

Both [Hono](https://hono.dev/docs/getting-started/nodejs) and [Elysia](https://elysiajs.com/integrations/node) support Node.js. The [MCP TypeScript SDK repository](https://github.com/modelcontextprotocol/typescript-sdk/blob/main/packages/middleware/hono/README.md) documents a Hono integration for Streamable HTTP. That gives the team a concrete starting point for /mcp alongside regular HTTP routes.

[Elysia Eden](https://elysiajs.com/eden/overview) and [Hono RPC](https://hono.dev/docs/guides/rpc) can derive client types from routes. Our worker and MCP tools also consume public data. Keep packages/contracts independent of the router. This avoids exposing a server app type to the browser. Either framework can follow this rule.

Before installing a framework, verify compatible published SDK and adapter versions on Node 24. Test an authenticated HTTP proposal and the equivalent MCP call, streaming cancellation, body parsing exactly once, and error mapping. Reconsider Elysia if the Hono adapter requires an unreleased SDK or substantial custom integration. No performance advantage is assumed.

Use the [backend skill](../../.agents/skills/papersnitch-backend/SKILL.md) and [contract check](../../.agents/skills/papersnitch-contracts/SKILL.md).
