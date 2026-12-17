# Queries

Match packages/contracts/src/endpoints/D/N.ts with packages/db/src/queries/D/N.ts. Inspect queries/tags/list-tags.ts under packages/db/src. Export the query by name through packages/db/public.ts. Use select plus the result name for reads. Import Database from ../../connection/database.ts and pass the existing connection as the first argument.

Infer the result from Drizzle. Select only public fields for public reads. Filter ownership, identifiers and versions in SQL. Use a stable order with a unique tie breaker for lists. Check cursor and limit behaviour against the contract. Decide missing and empty results from the operation requirements.

Choose one boundary per risk. For a storage guarantee, use disposable PostgreSQL and tests/database/N.test.mjs when a permanent test is justified. For a distinct HTTP guarantee use tests/integration/N.test.mjs. Run bash scripts/check-endpoint.sh D/N for a paired route with a matching integration test.

For DB-only work, keep HTTP files unchanged. Test the exported query directly. Use distinct fixtures with equal sort keys to prove the tie breaker. Assert exact projected keys, empty matches and excluded rows. Avoid fixed seed counts in new query tests. Keep inserted data isolated from other tests that use the same database.

For optional filters, cover no filters, each filter alone and combinations. For literal searches include a matching row with a wildcard character and a similar row without it. Empty results alone cannot prove a literal match.

For compound cursors compare the full ordered tuple exclusively. Test a tie across the page boundary, a full final page and an empty result. Fetch one extra row to detect continuation. Return the last visible key only if more rows exist.

Start pagination tests without a cursor. Walk pages at two limits to cover full and partial endings. Compare concatenated rows to an independent ordered result. Keep the cursor type free of undefined when the contract specifies null. If a caller guarantees valid inputs, omit duplicate checks and invalid-input tests for those values in the database query layer.

For private lookups test two owners with different rows. Check the exact public projection and identical missing and inaccessible results.
