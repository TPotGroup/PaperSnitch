---
name: papersnitch-backend
description: Implement PaperSnitch Elysia routes, authentication, service composition, core operations, repositories, MCP tools and workers.
---

Read ../papersnitch-repository/SKILL.md. For contract edits read ../papersnitch-contracts/SKILL.md and its validator reference. Inspect apps/api/src/api.ts, http.ts and services.ts before wiring an endpoint. Check the actual service signature and the matching test.

## HTTP

Register one operation on the supplied app. Use a named function with the operation name plus Route. Import the shared contract by name from @papersnitch/contracts and Api as a type from ../../http.ts.

```ts
export function getExampleRoute(app: Api) {
  return app.get(
    getExample.path,
    ({ params, query, services }) => services.getExample({ ...params, ...query }),
    getExample,
  )
}
```

Pass only the inputs the service takes. For protected routes use `{ ...contract, auth: true }` as the last argument and pass the request actor to the service. Public routes pass the contract directly. Elysia infers and validates input and output. Avoid casts, manual parsing, extra callback parameters and response scans. Register the route once in api.ts. The app supplies services and translates errors centrally.

## Operations

Bind dependencies in services.ts. Call the exported core operation for a write. Keep HTTP requests out of core. Pass trusted identity separately. Core enforces permissions and coordinates direct operation calls. Repositories select the requested rows, apply ownership filters and paginate. Preserve service checks until query tests cover the same restrictions. Keep transactions in db and extraction in documents. Translate MCP input and errors in the adapter. Run provider work in the worker.

Exercise app.handle with valid and invalid requests, private output, missing resources and applicable authentication cases. Check service arguments and status codes. Run the repository checks. Distinguish injected services from database or end-to-end coverage.

For a contract and route pair run `bash scripts/check-endpoint.sh D/N` from the root. Replace D/N with the actual domain and operation without .ts. Check both API and browser callers. For a failed request, isolate the input and compare the parsed values with the service arguments. Fix failures and repeat. Run `pnpm verify:ci` before integration.
