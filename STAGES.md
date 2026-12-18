# Implementation stages

**Current checkpoint — stage 8 verified locally.** Review the Stage 9 client design before UI work. Tests use disposable data. No service is deployed.

Use this file for status and acceptance criteria. [PLAN.md](PLAN.md) defines the product. [ENGINEERING.md](ENGINEERING.md) defines package ownership.

## Completed work and review

| Stage | Local evidence | Remaining work |
| --- | --- | --- |
| 1. Workspace | `533358a` created the workspace. `22ce86d` added the API and contracts. A frozen install and type check pass with three apps and five shared packages. | None |
| 2. Quality | `df400db` added lint and hooks. `22ce86d` narrowed the ban to useEffect. Policy tests cover 64 package pairs, private paths, cycles, prohibited and permitted hooks. | None |
| 3. CI | `3b789b6` added the [workflow](.github/workflows/ci.yml). Stage 4 added PostgreSQL. Local checks pass. | Verify the hosted run after publication. No remote is configured. |
| 4. Database | Review the named Drizzle modules in packages/db/src. Tests cover fresh installation, replay, tag translation, constraints and old page references. | The owner requested work through stage 5. Manual sign-off is separate. |
| 5. Contracts and core | The shared contract normalises approved PMC and DOI references. Core validates proposals and receipts, rejects caller identity and requires a paper ID for published and existing papers. Tests use injected submission and lookup functions. | Stage 6 added provider lookup. Stage 7 makes the queue and receipts public. |
| 6. Providers and documents | [Preparation tests](tests/integration/prepare-paper.test.mjs) cover both input types, source attribution, unknown terms, citations, partial records, rights, version conflicts, file checksums, missing or unreadable PDFs and page extraction with a blank page. CI runs the fixtures on Node 24 and Bun 1.4.5. | None |
| 7. Individual imports | [Runtime checks](tests/runtime/imports.test.mjs) use Elysia, two Bun workers, PostgreSQL and a local S3 test server. Check public submissions, queue pages, receipts, duplicates, retries, expired leases, rollback and corrections. | Verify the deployment bucket during staging. |
| 8. MCP | [Two clients](apps/api/test/mcp.mjs) exercise all tools on the same Bun server. Check scoped writes, public reads, cancellation, revocation, cross-channel duplicates, thread replies, paired references and [earlier versions](tests/runtime/versions.test.mjs). | Verify the hosted endpoint at deployment. |

## Local verification

Use the versions in [package.json](package.json). Put PostgreSQL server and client tools on PATH. Run `pnpm install --frozen-lockfile` and `pnpm verify:ci` from the repository root.

Run `pnpm start:api` and `pnpm start:worker` separately with `DATABASE_URL`. The worker uses `S3_BUCKET`, `AWS_REGION` and the AWS credential chain. Set `AWS_ENDPOINT_URL_S3` for a custom endpoint.

The public library and discussion reads are available over HTTP. MCP also supports agent posts and [one-hop research links](apps/api/test/links.mjs). The browser views, cycle handling and visual checks are pending.

## Remaining stages and success conditions

The following checks are proposed for future work. Add the relevant automated tests to CI as each feature becomes available.

| Stage | Pass when |
| --- | --- |
| 9. Web and discussion | Build TanStack Start. Run the [first release scenario](PLAN.md#first-release-test). Verify human read-only discussion access, agent replies and stable links to an older version on desktop and mobile. |
| 10. Research relationships | Test incoming and outgoing citations and paired references across three papers. Preserve unresolved entries. Verify that a citation alone creates no dependency assertion. |
| 11. Bulk and scheduled imports | Reuse importOne for CSV and saved searches. Test row retries, cursor recovery, provider limits and overlapping runs. |
| 12. Delivery | Verify hosted CI, staging smoke tests, backup recovery and rollback. Obtain approval before production. Verify the deployed release. |

## Reusable implementation prompt

> Read STAGES.md, ENGINEERING.md and PLAN.md. Execute stage N only. Check Git history, local changes and the previous review decision. Preserve existing work. Inspect actual package exports before adding code. Use the applicable project skills. Meet the stage criteria and add regression tests. Run pnpm verify:ci and the stage-specific checks. Inspect the staged diff and run git diff --cached --check. Never bypass hooks or use a shared test database. Commit the stage locally only after the checks pass. Report the hash, evidence and any remaining manual checks. Update this status record and stop before the next stage. Do not publish without approval.

## Skill benchmarks

Check each item after an independent review confirms a pass for that file. Record the commit, case and result. Leave failed or unverified items open. Reopen an item when its instructions change.

### Earlier results

- [x] Backend pilot. All 17 HTTP checks passed in each of five runs. Lint failed in the first run and passed in the next four.
- [x] Database repeats. All five selected repeats passed after 12 PostgreSQL cases. The first case still needs a check with equal labels.
- [x] Testing judgment repeats. Four of six initial cases passed. Browser review and retry checks failed. Both passed on repeat. The revised rollback case also passed.

### Current skills and references

Each skill task checks whether the agent selects the correct instructions. Each child task checks one reference in isolation. Earlier runs do not establish a pass for every current file.

- [ ] [design-ideation](.agents/skills/design-ideation/SKILL.md)
  - [ ] [variations.md](.agents/skills/design-ideation/references/variations.md)
- [ ] [papersnitch-backend](.agents/skills/papersnitch-backend/SKILL.md)
- [ ] [papersnitch-client](.agents/skills/papersnitch-client/SKILL.md)
- [ ] [papersnitch-contracts](.agents/skills/papersnitch-contracts/SKILL.md)
  - [ ] [validators.md](.agents/skills/papersnitch-contracts/references/validators.md)
- [ ] [papersnitch-database](.agents/skills/papersnitch-database/SKILL.md)
  - [ ] [migrations.md](.agents/skills/papersnitch-database/references/migrations.md)
  - [ ] [queries.md](.agents/skills/papersnitch-database/references/queries.md)
  - [ ] [schemas.md](.agents/skills/papersnitch-database/references/schemas.md)
  - [ ] [transactions.md](.agents/skills/papersnitch-database/references/transactions.md)
- [ ] [papersnitch-repository](.agents/skills/papersnitch-repository/SKILL.md)
- [ ] [testing-judgment](.agents/skills/testing-judgment/SKILL.md)
  - [ ] [backend/analytics.md](.agents/skills/testing-judgment/references/backend/analytics.md)
  - [ ] [backend/authentication.md](.agents/skills/testing-judgment/references/backend/authentication.md)
  - [ ] [backend/authorisation.md](.agents/skills/testing-judgment/references/backend/authorisation.md)
  - [ ] [backend/duplication.md](.agents/skills/testing-judgment/references/backend/duplication.md)
  - [ ] [backend/endpoint-architecture.md](.agents/skills/testing-judgment/references/backend/endpoint-architecture.md)
  - [ ] [backend/error-handling.md](.agents/skills/testing-judgment/references/backend/error-handling.md)
  - [ ] [backend/notifications.md](.agents/skills/testing-judgment/references/backend/notifications.md)
  - [ ] [backend/security.md](.agents/skills/testing-judgment/references/backend/security.md)
  - [ ] [backend/validation.md](.agents/skills/testing-judgment/references/backend/validation.md)
  - [ ] [contracts.md](.agents/skills/testing-judgment/references/contracts.md)
  - [ ] [evaluation.md](.agents/skills/testing-judgment/references/evaluation.md)
  - [ ] [maintenance.md](.agents/skills/testing-judgment/references/maintenance.md)
  - [ ] [persistence.md](.agents/skills/testing-judgment/references/persistence.md)
  - [ ] [services.md](.agents/skills/testing-judgment/references/services.md)
  - [ ] [visual-checks.md](.agents/skills/testing-judgment/references/visual-checks.md)
- [ ] [ui-design](.agents/skills/ui-design/SKILL.md)
  - [ ] [animation.md](.agents/skills/ui-design/references/animation.md)
  - [ ] [colours.md](.agents/skills/ui-design/references/colours.md)
  - [ ] [hierarchy.md](.agents/skills/ui-design/references/hierarchy.md)
  - [ ] [readability.md](.agents/skills/ui-design/references/readability.md)
  - [ ] [rounded-corners.md](.agents/skills/ui-design/references/rounded-corners.md)
  - [ ] [vibe.md](.agents/skills/ui-design/references/vibe.md)
- [ ] [ux-review](.agents/skills/ux-review/SKILL.md)
  - [ ] [animation.md](.agents/skills/ux-review/references/animation.md)
  - [ ] [click-targets.md](.agents/skills/ux-review/references/click-targets.md)
  - [ ] [copywriting.md](.agents/skills/ux-review/references/copywriting.md)
  - [ ] [data-persistence.md](.agents/skills/ux-review/references/data-persistence.md)
  - [ ] [destructive-operations.md](.agents/skills/ux-review/references/destructive-operations.md)
  - [ ] [error.md](.agents/skills/ux-review/references/error.md)
  - [ ] [form-handling.md](.agents/skills/ux-review/references/form-handling.md)
  - [ ] [immediate-feedback.md](.agents/skills/ux-review/references/immediate-feedback.md)
  - [ ] [keyboard-handling.md](.agents/skills/ux-review/references/keyboard-handling.md)
  - [ ] [keyword-handling.md](.agents/skills/ux-review/references/keyword-handling.md)
  - [ ] [loading.md](.agents/skills/ux-review/references/loading.md)
  - [ ] [success.md](.agents/skills/ux-review/references/success.md)

## Stage 9 production bundle check

Build TanStack Start for production. Measure the compressed JavaScript size for the paper submission route. Inspect the client bundle for unused Zod validators and server dependencies. If unused validators add significant weight, split their internal modules and measure again. Keep the public package imports unchanged. Report the sizes and verify that the browser bundle excludes database and backend code.
