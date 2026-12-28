---
name: papersnitch-add-source
description: Add a named or linked source of paper metadata or original documents to PaperSnitch. For sources of investigations, findings, or notices, use papersnitch-add-project.
---

## Inspect before editing

Work from the assigned PaperSnitch root. A name or URL is enough to start. Find the official API or export, its reuse terms and one real record with a DOI or PMC ID. Use an exact sample identifier from the provider's documentation when available. Fetch that record without credentials if the service offers public access. Use the response to choose the lookup key and fields. Start the adapter and fixture once you have the sample. Ask only if the provider is ambiguous or a required input is unavailable.

Run this first to inspect the provider path.

```sh
cat packages/core/src/papers/source-record.ts packages/core/src/papers/merge-records.ts
cat packages/providers/src/crossref/adapter.ts packages/providers/src/fetch-source.ts packages/providers/public.ts
cat apps/worker/src/prepare-paper.ts packages/db/src/queries/imports/provider-limit.ts
rg -n 'crossrefWork|provenance|missing-pdf' tests/fixtures/providers.mjs tests/integration/prepare-paper.test.mjs
```

## Compose

1. Add `packages/providers/src/<id>/adapter.ts`. Use the same stable lowercase ID in the adapter and each registration. Follow Crossref. Use `fetchSource` with a fixed HTTPS origin and add that exact origin to `packages/providers/src/fetch-source.ts`. Validate the JSON in `extract`. Set `PaperSource<Raw>` to the full return value, including URL and timestamp. For a DOI lookup, accept the record only if `normalizeDoi(returnedDoi) === ref`. Return `undefined` for absent or mismatched records.
2. Map only verified fields in `transform`. Set `source`, `recordId`, `sourceUrl`, `retrievedAt`, `ids`, `terms` and `locations`. Preserve date precision and leave unknown fields unset. A publisher name alone is insufficient to set `journal`. Use empty `locations` for metadata. Keep the PMC document path and shared version, checksum and licence checks for a metadata provider. A link to a PDF or a metadata reuse licence is insufficient to grant document rights.
3. Add the ID in `packages/contracts/src/paper.ts`. Follow the [contracts skill](../papersnitch-contracts/SKILL.md). Export the adapter from `packages/providers/public.ts`. Add `name`, `url` and `description` to `apps/web/src/paper-sources.ts`. The existing source page uses this registry. A new route or schema migration is unnecessary for a metadata provider.
4. Connect the adapter in `apps/worker/src/prepare-paper.ts`. For a second DOI registry, put the optional lookup in the `else` after `if (work) records.push(work)`. Add its ID to the provider union in `packages/db/src/queries/imports/provider-limit.ts`. Use `!db || await takeProviderSlot(db, id)` to try a slot once and support direct worker calls. Inside that branch use `lookup(undefined, id, adapter, doi)` so it cannot take a second slot. Catch request errors there. If there is a database and the error is a `ProviderDelay`, call `pauseProvider` for that ID. Keep the global pause set and the required PMC and Crossref calls unchanged.

5. Before running checks, edit `tests/fixtures/providers.mjs` and `tests/integration/prepare-paper.test.mjs`. Let the existing Crossref mock return HTTP 404 for an explicit null. Intercept only the new provider's origin in the new tests and delegate all other URLs to `providerFetch`. Use a licensed PMC fixture to check a match and an absent, different, or failed lookup. Use the existing tests for normal Crossref success. Their fetch mock rejects an unexpected network request. Include a metadata-only case with no PDF.

## Verify before returning

Run this after adding the tests. For a new source that imports an original, exercise the shared document eligibility path.

```sh
bash .agents/skills/papersnitch-add-source/scripts/verify.sh
```

Check that the output lists the new tests. Report the public sample, the files changed, and the checks that ran. Leave the implementation in the checkout for review.
