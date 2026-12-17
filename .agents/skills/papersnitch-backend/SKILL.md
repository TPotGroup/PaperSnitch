---
name: papersnitch-backend
description: Implement or edit PaperSnitch Elysia routes, authentication, core operations, MCP tools and workers.
---

## Inspect

Read ../papersnitch-repository/SKILL.md. Find the contract, api.ts, http.ts, callers, route inventory and matching tests. Read the operation signature and package exports. If core requires a callback, search its type across packages/db/src and inspect packages/db/public.ts for a factory returning that type. Check this before reporting a missing query. Load the database or contracts skill only for edits to that layer.

If public behaviour remains ambiguous, ask one concrete question with the choices and wait. Never propose a default that takes effect without an answer. Leave dependent files unchanged. A delegated agent sends the question to its parent and returns blocked.

## Wire

- Match the contract path under apps/api/src/endpoints. Follow endpoints/tags/list-tags.ts. Name the function register + PascalCase operation + Route. Use the supplied Api, db and inferred context. Use the contract method, path and validation schemas directly.
- Match the function signature. Pass query or body unchanged when it already matches. Avoid rebuilding fields or adding undefined keys. Merge { ...params, ...query } only for a combined input. Avoid manual parsing, casts, response scans, unnecessary aliases and forwarding services.
- Public reads call named @papersnitch/db queries. Call core functions directly for permissions, decisions and coordination. Keep HTTP out of core, transactions in db, extraction in documents and provider work in the worker. Translate MCP errors in its adapter.
- For protected routes enable the existing authentication mechanism and pass the verified actor separately. Register only implemented operations.
- Create one app in api.ts. For multiple routes register each once on that app and return app. Preserve existing routes and exact inventory checks. Move a superseded unknown-path test to an unused path.
- For a null lookup requiring 404, throw Elysia's NotFoundError through the shared error handler. Keep empty lists valid. Map malformed JSON (PARSE) centrally to 400 absent another policy. Keep field validation errors at 422.

## Verify

Use ../testing-judgment/SKILL.md for test decisions and its backend reference for the relevant concern. Run existing checks. For a settled, uncovered failure, extend the smallest useful case. Use globalThis.Request and app.handle in .mjs for HTTP behaviour. Prefer the real database when stored state determines the outcome.

For a protected lookup, a valid non-owner request can expose a missing ownership filter. Check the agreed public result and absence of leaks or forbidden effects. For parsing, exercise the consumer only when a mistake would change a consequential outcome. Avoid repeating the contract suite, inspecting private calls or changing production signatures for tests.

Run the entire block at the root with Node 24 or later, including after small edits. Report all five outcomes.

```sh
node --test tests/integration/*.test.mjs
node_modules/.bin/prettier --check apps/api tests/integration
node_modules/.bin/eslint apps/api tests/integration --max-warnings 0
node_modules/.bin/tsc -p apps/api --noEmit
node scripts/boundaries.mjs
```

Fix failures and repeat. Flag skipped checks. Run pnpm verify:ci before integration. When a matching integration test exists, also run bash scripts/check-endpoint.sh D/N with the operation path.
