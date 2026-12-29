---
name: papersnitch-database
description: Implement or review PaperSnitch Drizzle queries, PostgreSQL schemas, transactions, migrations and database tests.
---

Read ../papersnitch-repository/SKILL.md. Inspect packages/db/public.ts and the matching domain files in packages/db/src and packages/contracts/src.

Before editing, check the request, plans, contracts, callers and tests for decisions that affect the result. If a decision is missing, ask the user or parent a direct question. State the alternatives and wait for an answer. Do not select a default and ask for objections. If no answer is available, report the blocked work and leave it unchanged.

Use ../testing-judgment/SKILL.md before adding tests. The examples in the references are possible checks. Select those relevant to the change. Probe only material application risks. Read only the references that apply.

- [Queries](references/queries.md) for query files, exports, reads and tests.
- [Schemas](references/schemas.md) for tables, inserts and shared validators.
- [Transactions](references/transactions.md) for consistent reads and atomic writes.
- [Migrations](references/migrations.md) for schema changes and seeds.

## Database tests

- Follow tests/database/list-tags.test.mjs. Use the public database entry and Node built-ins. Root tests cannot import zod, pg or drizzle-orm from packages/db. Avoid createRequire and private imports. Check Zod rejections with { name: 'ZodError' }.
- Register pool cleanup before writes. Use db.$client.query with parameters for independent fixtures. Delete only the exact test rows.
- Test files run concurrently. A committed change to seeded data can break another test before cleanup. Use a separate database or roll back an uncommitted transaction. Keep seed assertions intact.
- In a rollback test, use the transaction handle for setup, query and inspection. A different connection cannot see uncommitted rows. Use tx.execute with constant SQL strings. Never interpolate runtime values into SQL strings.
