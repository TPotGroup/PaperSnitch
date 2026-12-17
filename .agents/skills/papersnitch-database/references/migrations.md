# Migrations

Change the named Drizzle domain module first. Run pnpm db:generate. Inspect the generated SQL, journal and snapshot in packages/db/drizzle. Check existing data before adding required fields or removing columns.

Run bash scripts/test-db.sh. It creates a temporary cluster and runs the migrations and seed files twice. Check the generated snapshot against the current schema with pnpm test:contracts. Use a separate, explicitly selected development database for pnpm db:migrate.

If pnpm is unavailable, run (cd packages/db && node node_modules/drizzle-kit/bin.cjs generate) from the root. Keep applied migrations unchanged. Verify the upgrade on a populated database as well as a fresh installation.
