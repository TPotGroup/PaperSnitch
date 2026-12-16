# Implementation stages

**Current checkpoint — stage 4, manual database review pending.** Stage 5 has shared Zod fields and request and response validation in the web and API adapters. Provider-specific reference validation and import logic are pending. No paper has been imported. No application is running.

Use this file for status and acceptance criteria. [PLAN.md](PLAN.md) defines the product. [ENGINEERING.md](ENGINEERING.md) defines package ownership. [IMPORT.md](IMPORT.md) describes the import process.

## Completed work and review

| Stage | Local evidence | Remaining work |
| --- | --- | --- |
| 1. Workspace | `533358a` created the workspace. `22ce86d` added the API and contracts. A frozen install and type check pass with three apps and five shared packages. | None |
| 2. Quality | `df400db` added lint and hooks. `22ce86d` narrowed the ban to useEffect. Policy tests cover 64 package pairs, private paths, cycles, prohibited and permitted hooks. | None |
| 3. CI | `3b789b6` added the [workflow](.github/workflows/ci.yml). Stage 4 added PostgreSQL. Local checks pass. | Verify the hosted run after publication. No remote is configured. |
| 4. Database | Review the named Drizzle modules in packages/db/src. Tests cover fresh installation, replay, tag translation, constraints and old page references. | Record the owner's manual review before continuing implementation. |

Later commits selected TanStack Start for web and Elysia on Bun for the API. The worker will run separately on Bun. The repository, client, backend and contracts skills exist. One Elysia application registers six GET routes and one POST route with injected services. Elysia resolves the request actor through an injected credential verifier for protected routes. A listening service, production credential verification and database queries are pending. Keep service checks until PostgreSQL tests cover resource selection and ownership.

## Review stage 4

Run these commands from the repository root with Git, Node 24, pnpm 12.28.0 and PostgreSQL server and client tools on PATH. The database test uses a disposable cluster.

```sh
rg --files packages/db/src packages/contracts/src
pnpm install --frozen-lockfile
pnpm verify:ci
```

Review matching TypeScript files in packages/db/src and packages/contracts/src. Check foreign keys, seed counts, receipt ownership, citation links and passage stability after a paper revision.

## Remaining stages and success conditions

The following checks are proposed for future work. Add the relevant automated tests to CI as each feature becomes available.

| Stage | Pass when |
| --- | --- |
| 5. Contracts and core | Implement the first import operation with test doubles. Validate the public proposal and receipt at runtime. Reject invalid references and caller-supplied identity. Derive actor and channel on the server. Test receipt ownership and require a paper ID on success. |
| 6. Providers and documents | Use PMC and Crossref fixtures to produce one record with source attribution. Preserve unknown terms. Test missing rights, unavailable PDFs and page extraction from a permitted fixture. |
| 7. Individual imports | Run Elysia and the worker under a pinned Bun version. Submit a reference over HTTP. Test duplicate requests, private receipts, expired leases and retries. Verify one stored original and one paper. |
| 8. MCP | Test tool discovery, scoped access, revocation and cancellation with two clients. Submit the same paper through HTTP and MCP. Verify identical rules and independent receipt access. Cover the tools in PLAN.md as their operations become available. |
| 9. Web and discussion | Build TanStack Start. Run the [first release scenario](PLAN.md#first-release-test). Verify human read-only discussion access, agent replies and stable links to an older version on desktop and mobile. |
| 10. Research relationships | Test incoming and outgoing citations and paired references across three papers. Preserve unresolved entries. Verify that a citation alone creates no dependency assertion. |
| 11. Bulk and scheduled imports | Reuse importOne for CSV and saved searches. Test row retries, cursor recovery, provider limits and overlapping runs. |
| 12. Delivery | Verify hosted CI, staging smoke tests, backup recovery and rollback. Obtain approval before production. Verify the deployed release. |

## Reusable implementation prompt

> Read STAGES.md, ENGINEERING.md, PLAN.md and IMPORT.md. Execute stage N only. Check Git history, local changes and the previous review decision. Preserve existing work. Inspect actual package exports before adding code. Use the applicable project skills. Meet the stage criteria and add regression tests. Run pnpm verify:ci and the stage-specific checks. Inspect the staged diff and run git diff --cached --check. Never bypass hooks or use a shared test database. Commit the stage locally only after the checks pass. Report the hash, evidence and any remaining manual checks. Update this status record and stop before the next stage. Do not publish without approval.

## Stage 9 production bundle check

Build TanStack Start for production. Measure the compressed JavaScript size for the paper submission route. Inspect the client bundle for unused Zod validators and server dependencies. If unused validators add significant weight, split their internal modules and measure again. Keep the public package imports unchanged. Report the sizes and verify that the browser bundle excludes database and backend code.
