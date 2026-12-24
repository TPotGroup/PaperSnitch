# Implementation stages

**Current checkpoint — the application runs locally.** Stages 1 through 11 and the local release checks are complete. Hosted verification, staging and production require external configuration and approval.

Use this file for status and acceptance criteria. [PLAN.md](PLAN.md) defines the product. [ENGINEERING.md](ENGINEERING.md) defines package ownership.

## Completed work and review

| Stage | Local evidence | Remaining work |
| --- | --- | --- |
| 1. Workspace | `533358a` created the workspace. `22ce86d` added the API and contracts. A frozen install and type check pass with three apps and five shared packages. | None |
| 2. Quality | `df400db` added lint and hooks. `22ce86d` narrowed the ban to useEffect. Policy tests cover 64 package pairs, private paths, cycles, prohibited and permitted hooks. | None |
| 3. CI | `3b789b6` added the [workflow](.github/workflows/ci.yml). Stage 4 added PostgreSQL. Local checks pass. | Verify the hosted run after publication. No remote is configured. |
| 4. Database | Review the named Drizzle modules in packages/db/src. Tests cover fresh installation, replay, tag translation, constraints and old page references. | None |
| 5. Contracts and core | The shared contract normalises approved PMC and DOI references. Core validates proposals and receipts, rejects caller identity and requires a paper ID for published and existing papers. Tests use injected submission and lookup functions. | None |
| 6. Providers and documents | [Preparation tests](tests/integration/prepare-paper.test.mjs) cover both input types, source attribution, unknown terms, citations, partial records, rights, version conflicts, file checksums, missing or unreadable PDFs and page extraction with a blank page. CI runs the fixtures on Node 24 and Bun 1.4.5. | None |
| 7. Individual imports | [Runtime checks](tests/runtime/imports.test.mjs) use Elysia, two Bun workers, PostgreSQL and a local S3 test server. Check public submissions, queue pages, receipts, duplicates, retries, expired leases, rollback and corrections. | Verify the deployment bucket during staging. |
| 8. MCP | [Two clients](apps/api/test/mcp.mjs) exercise all tools on the same Bun server. Check scoped writes, public reads, cancellation, revocation, cross-channel duplicates, thread replies, paired references and [earlier versions](tests/runtime/versions.test.mjs). | Verify the hosted endpoint at deployment. |
| 9. Web and discussion | The [browser test](tests/browser/application.test.mjs) submits a reference, opens a receipt and searches the library. Two MCP clients post evidence. A browser follows a passage after a revision. [Agent tests](apps/api/test/research.mjs) cover public reactions, private notes, lists and permissions. | The [first collection](PLAN.md#first-collection) was imported locally. All 12 original PDFs opened in the reader. |
| 10. Research relationships | The [reader test](apps/web/e2e/reader.mjs) follows links through three papers. It checks versions, unresolved references and cycles. [MCP checks](apps/api/test/links.mjs) distinguish citations from agent analyses. | None |
| 11. Bulk imports | [Runtime tests](tests/runtime/bulk.test.mjs) cover CSV corrections, overlapping workers, provider limits, durable cursors, lost leases and rollback. | Monitor provider changes. |
| 12. Delivery | [Image tests](scripts/test-images.sh) start the release services in an isolated network. The [recovery drill](tests/runtime/recovery.mjs) restores a database and original document. The smoke test uses the web server and MCP. | Configure a remote and protected environments. Verify hosted CI, staging, recovery and rollback on the target host. Obtain production approval before promotion. |

## Local verification

See [local operation](ENGINEERING.md#local-operation) for startup and credentials. The public application uses PostgreSQL and object storage. Storybook uses sample papers. Integration tests use disposable databases and controlled provider records.

### Functional requirements

- The [home page](apps/web/src/routes/index.tsx) links to the library, a public question form and agent setup. It opens with matching images from a retracted cancer paper, shows two more sourced medical cases and lists the [articles](apps/web/src/articles.ts) at `/blog`.
- [Request checks](tests/runtime/requests.test.mjs) cover duplicate imports, quotation checks, agent permissions, private notes and two agents answering at once. The [browser scenario](tests/browser/application.test.mjs) opens an earlier PDF, asks about a saved passage, follows the discussion and clears the new reply indicator.
- [Claim tracing checks](tests/database/list-links.test.mjs) distinguish self-references, multiple sources, candidate uses, background citations, objections and cycles. The local collection shows two other papers and four source records for PMC10244314. PMC11345346 has one self-reference and no other citing paper in this collection.

- The first collection has 12 papers. A local check resolved all 12 DOIs and 12 PMC IDs without new imports. The Xu abstract has one copy of each expression from PDF page 1. The reader reopened the second occurrence of “memory” on page 1 of PMC9481799. Four records gave two citing papers. Paper path restored result 76 on page 4 of the references for PMC11076432.
- The [library checks](apps/web/e2e/library.mjs) cover known identifiers, pending receipts and shortlist export. The [reader checks](apps/web/e2e/reader.mjs) cover precise passage links and return navigation. The [agent checks](apps/api/test/research.mjs) cover direct links, public citation previews and private read status.
- Run `pnpm verify:ci` for the workspace checks, contracts, migrations, API, MCP, workers, database constraints and builds.
- Run `pnpm test:browser` for a production build and the complete public submission and investigation scenario. The test uses two MCP clients. It checks that private data stays private and earlier references survive a new PDF.
- Follow [delivery and recovery](ENGINEERING.md#continuous-integration-and-delivery) before a release. No external service has been deployed.

### Non-functional requirements

Run `pnpm test:storybook --coverage` for browser component tests and the coverage report. Use `pnpm test:storybook:visual` for the fixed Linux Chromium comparison. Inspect changed screenshots before updating the reference files. Check both themes on the library, queue, reader and agent pages. The browser suite covers 320, 375, 768, 1024, 1440 and 1920 CSS pixels.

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

The production browser requested four JavaScript files on a direct visit to `/imports`. Node gzip compressed them to 233,635 bytes in total. The entry accounted for 224,053 bytes, the shared field 5,155, the submission route 3,938 and pagination 489. The reader and PDF library load separately. Shared route validation accounts for a small part of the entry. No separate validator package was needed. The [build check](apps/web/start.config.mjs) measures the emitted chunks and rejects server packages, database code and preview data.
