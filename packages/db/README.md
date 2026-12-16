# Stage 4 review

From the repository root run `pnpm verify:ci` with PostgreSQL 14 or 16 binaries on PATH. The test starts its own server on a private Unix socket, with TCP disabled. It removes its temporary data on exit. No existing server is required.

- [Migration runner](migrate.sql) applies numbered files in one transaction under a lock. Add a new numbered migration for changes. Applied versions are skipped.
- [Taxonomy](migrations/001_taxonomy.sql) defines the translation view. [Library](migrations/002_library.sql) adds the remaining records and foreign keys. Existing source terms must have matching source records before that foreign key can be enforced. The upgrade fixture contains only taxonomy seeds.
- [Seeds](seed.sql) update categories and tags by ID and add mappings. Removing a mapping from a CSV will not delete it from a database. Use an explicit migration to remove obsolete mappings.
- [Database tests](../../tests/database.sql) exercise both installation paths. The original SQLite check only used memory. There is no persistent SQLite file to convert.

For an explicitly selected development database, run `psql -X -d "$DATABASE_URL" -f packages/db/migrate.sql` and then `psql -X -d "$DATABASE_URL" -f packages/db/seed.sql` from the root. Both commands write data. The automated test requires neither command.

Review the version and page keys, the separation of citations and agent assertions, and the ownership of import receipts. Application permissions, immutable storage and runtime adapters remain future work.
