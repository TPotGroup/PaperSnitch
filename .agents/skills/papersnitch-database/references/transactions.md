# Transactions

Call createDatabase() once at startup. Keep DATABASE_URL validation in packages/db/src/connection/env.ts. The caller closes db.$client on shutdown. Keep transaction boundaries in packages/db. Use the transaction handle for every statement that must commit together. Keep network requests outside the transaction.

Use plain queries for low-risk catalogue reads such as list-tags. Reserve repeatable read for a required consistent snapshot across statements. A single SELECT already uses one snapshot. Test rollback for related writes and concurrent access when uniqueness or ownership depends on it.

When a write promises a row, guard a missing RETURNING row inside the transaction. Under noUncheckedIndexedAccess destructuring alone can widen the inferred return type to include undefined. Force a real failure in the second write and verify that the first left no row.

For unique writes, run simultaneous calls on separate pooled connections with the same key and different payloads. Assert the specified outcome for every caller and inspect both tables for overwrites and orphan rows. Distinguish duplicate rejection from returning the original row. Ask if this behaviour is unspecified.
