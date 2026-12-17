# Schemas

Keep one domain module per matching contracts module. Drizzle Kit reads packages/db/src/*.ts. Put connection and query code in subdirectories. Keep tables private. Use direct .ts imports within db.

Reuse fields and constants from @papersnitch/contracts for insert schemas and SQL constraints where possible. Keep private storage fields out of public objects. Check storage constraints with raw SQL. Use existing validation checks for insert schemas. Avoid duplicating field tests in both layers. Include new tables in the migration comparison. Follow the contracts skill when editing validators.

For writes, inspect the existing insert schema and shared fields before constructing validation. Restrict caller-controlled keys explicitly. A normal Zod object can discard unknown keys silently. Parse before writing, use the parsed output and check persisted values. Verify rejected input leaves the database unchanged.

If an insert promises one row, check that RETURNING produced a row before returning it. Inspect the inferred return type for unintended undefined values.
