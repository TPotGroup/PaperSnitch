---
name: papersnitch-repository
description: Locate PaperSnitch files, trace related operations across workspaces and check naming, imports and package boundaries.
---

Run commands from the workspace root. Search with `rg --files apps packages tests | rg 'get-paper'` and `rg -n 'getPaper' apps packages tests`. Replace the example names with the operation. Read existing callers and tests even if imports are unresolved. Create missing files for a new operation.

Use a plural domain D and a verb-first kebab-case name N. Keep D/N identical across layers.

| Purpose | Path |
| --- | --- |
| Domain fields and tables | packages/{contracts,db}/src/<domain>.ts |
| Shared validators | packages/contracts/src/shared/ |
| Package entry | packages/<package>/public.ts |
| Contract export | packages/contracts/public.ts |
| Contract | packages/contracts/src/endpoints/D/N.ts |
| Database query | packages/db/src/queries/D/N.ts |
| Core operation | packages/core/src/operations/D/N.ts |
| HTTP registration | apps/api/src/endpoints/D/N.ts |
| Browser caller | apps/web/src/api/D/N.ts |
| HTTP tests | tests/integration/N.test.mjs |

Import direct relative files with .ts or .tsx inside a workspace. Import another package by its @papersnitch root. For a new contract, run `cat packages/contracts/public.ts` from the root. This file is beside package.json. Append one named export from `./src/endpoints/D/N.ts` if missing. Never replace the file. Verify the other exports remain. Only public.ts can re-export symbols. Never import another app.

Read the applicable sibling SKILL.md once. Use papersnitch-contracts for schemas, papersnitch-database for Drizzle, papersnitch-backend for server work and papersnitch-client for browser changes. If two choices affect public behaviour, check the request, plans, callers and tests. Ask about any remaining ambiguity before deciding. A delegated agent sends the question to its parent. Continue independent work.
