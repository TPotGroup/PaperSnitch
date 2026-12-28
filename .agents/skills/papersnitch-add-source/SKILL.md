---
name: papersnitch-add-source
description: Add or extend a PaperSnitch bridge that imports paper metadata or licensed originals from a named provider. Use for requests like "Add DataCite as a paper source."
---

# Add a paper source

Make the integration in the checkout and verify it locally. A named provider is enough to start. Check its official API, a public example record and what the provider permits PaperSnitch to retain.

1. Follow `packages/providers/src/crossref/adapter.ts` and the `PaperSource` contract in `packages/core/src/papers/source-record.ts`. Validate the response in `extract`. Map it to `RecordV1` in `transform`. Keep original IDs, URLs and attribution. Use the existing fetch helper and a fixed provider origin. For a JSON:API example, see the [DataCite DOI example](https://support.datacite.org/docs/api-get-doi).
2. Register the same ID in `packages/contracts/src/paper.ts`, export the adapter through `packages/providers/public.ts`, connect it in `apps/worker/src/prepare-paper.ts`, and add its directory entry in `apps/web/src/paper-sources.ts`.
3. For metadata-only feeds, use empty `locations` and match by exact identifier. Call a fallback DOI provider only when the primary registry has no record. Keep ordinary imports working if the added provider fails. Preserve existing metadata priorities and the precision of publication dates. Keep the original file, version and licence checks in the shared import path.
4. Extend the fetch allowlist for the exact provider host. Read `packages/db/src/queries/imports/provider-limit.ts` before adding a worker lookup. The adapter's `PaperSource<T>` type must match the complete successful value from `extract`, including any URL or timestamp envelope. Extend `tests/fixtures/providers.mjs` and `tests/integration/prepare-paper.test.mjs` for a match, an absent record and an ordinary existing-source import. Run `node_modules/.bin/bun test tests/integration/prepare-paper.test.mjs`, the type check and the boundary check. If the pnpm shim fails, use Corepack or run `node_modules/.bin/tsc -p apps/worker --noEmit` and `node scripts/boundaries.mjs` directly. Fix check failures before calling the bridge complete.

See [import processing](../../../ENGINEERING.md#import-processing) for the provider boundary.
