---
name: papersnitch-add-project
description: Add or extend a PaperSnitch bridge for a named independent research project that publishes findings, audits, or formal notices. Use for requests like "Add Retraction Watch as an independent project."
---

# Add an independent project

Make the integration in the checkout and verify it locally. First choose between a bounded feed adapter and a reviewed manifest. For either path, get one verifiable public record and put it in a local test or manifest before attempting a bulk import.

If the front page has no feed, search for the project name with “data download”, “API”, or “CSV”. Check named publishing partners, official documentation, and linked data repositories. For example, Crossref hosts the [Retraction Watch data guide](https://www.crossref.org/documentation/retrieve-metadata/retraction-watch/) and the [official export](https://gitlab.com/crossref/retraction-watch-data). Its [single notice record](https://api.crossref.org/v1/works/10.1538/expanim.54.1.r1) is enough to verify a small manifest. Use the stable record ID from the update metadata and the original paper DOI from the same update.

1. Read [Add an independent research source](../../../OPERATIONS.md#add-an-independent-research-source). Use `packages/db/scripts/finding-sources/audit-science.mjs` for pages or `duped.mjs` for a snapshot. Map a real public example to the shared finding contract. Keep stable record IDs, original evidence URLs, dates and identifiers. Attribute the result to the project and preserve its stated status. A notice does not establish why a paper was retracted.
2. Register the adapter in `packages/db/scripts/finding-sources/sources.mjs`. The importer registers the slug for `/projects/<id>`. Use the shared import path for matching, queueing, refresh and persistence. Ignore absent records during refresh unless the source explicitly signals withdrawal.
3. Check the feed size and record count. The snapshot reader accepts 8 MiB and 10,000 findings. For a supplied sample export or a feed outside either limit without a bounded endpoint, write a reviewed manifest first. Set `id`, `name`, `methodology`, and `findings`. For each finding copy its stable record ID, title, source URL and optional publication date. Put the original paper title and identifiers in `papers`. See the full example in `OPERATIONS.md`.
4. Run `bash scripts/test-db.sh findings-manifest path/to/manifest.json`. This command creates and removes its own database. No existing database configuration is needed. For an automated adapter, verify a bounded local import and test statuses and missing identifiers. Use the existing project route and keep oversized exports out of the scheduled registry.
