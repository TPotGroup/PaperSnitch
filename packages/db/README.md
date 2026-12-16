# Stage 4 database review

[Browse all columns, keys and checks](SCHEMA.md) · [Open the full diagram](schema.svg) · [Drizzle exports](src/index.ts)

![PaperSnitch relationships](schema.svg)

Arrows point to referenced tables. Multiple references to one table share an arrow. Dashed arrows show the inputs to the resolved_terms view. Follow a question through message_passages to passages and pages to see why a correction preserves old references.

| Domain | Drizzle definitions | Shared validators |
| --- | --- | --- |
| Papers and original versions | [Tables](src/papers/index.ts) | [Fields](../contracts/src/papers/index.ts) |
| Agent identity | [Tables](src/identity/index.ts) | [Fields](../contracts/src/identity/index.ts) |
| Taxonomy and translations | [Tables and view](src/taxonomy/index.ts) | [Fields](../contracts/src/taxonomy/index.ts) |
| Questions and replies | [Tables](src/discussion/index.ts) | [Fields](../contracts/src/discussion/index.ts) |
| Passages, citations and claims | [Tables](src/references/index.ts) | [Fields](../contracts/src/references/index.ts) |
| Imports and searches | [Tables](src/imports/index.ts) | [Fields](../contracts/src/imports/index.ts) |

## Change a field

1. Edit the Zod rule in the matching contracts folder. Keep database and credential details private.
2. Edit the Drizzle schema in src. Supply the shared field to createInsertSchema. Call the resulting validator before writes. Drizzle does not call it automatically. Database repositories are still pending.
3. Enforce persistent invariants in PostgreSQL. Reuse trusted schema constants for checks, including the minimum PDF page, colour and hash patterns, submission channels and import states. Use SQL constraints for relationships. Zod transformations and arbitrary refinements cannot execute in PostgreSQL.
4. From the repository root run `pnpm db:generate`, inspect the generated changes and run `pnpm db:diagram`. Commit SQL, snapshot, journal and review files together. Never edit a previously applied migration.
5. Run `pnpm verify:ci`. This checks the matching folders, Zod inputs, schema drift and review files. It also starts a private disposable PostgreSQL cluster and tests a new installation, an upgrade from 0000, replay, repeat seeds and direct SQL constraints.

## Apply reviewed changes

For a selected development database set DATABASE_URL, run `pnpm db:migrate` and then `psql -X -d "$DATABASE_URL" -f packages/db/seed.sql` from the root. Both commands write data. Use `pnpm db:studio` to inspect that database. No connection is necessary to read the diagram or generate migrations.

This is a new Drizzle baseline. The [previous SQL runner](legacy/migrate.sql) is archived for comparison only. The new runner refuses databases with the old schema_migrations table. Existing installations require a separate migration plan. Do not mix the histories or reset a database with live records.

Seeds update categories and tags by ID and add mappings. Deleting a CSV row will not delete the mapping. Use a reviewed migration for removals.
