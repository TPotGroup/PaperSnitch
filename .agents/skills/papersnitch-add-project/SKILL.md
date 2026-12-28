---
name: papersnitch-add-project
description: Add a named or linked independent investigation hub to PaperSnitch. Use for collections of published findings, audits, or formal notices from a feed or export.
---

## Inspect before editing

Work from the assigned PaperSnitch root. Start from the project name or URL. Find the official data download or API, its reuse terms and one real finding with its published evidence URL. If there is no feed on the home page, follow official downloads and publishing partners. The feed host and the project name can differ. Use a partner record when its metadata attributes the finding to the requested project. Keep the project as the source and the original finding as evidence. A published finding with verified metadata is enough for a reviewed manifest.

Check the export size before downloading it. If it is too large, use an official example, a bounded endpoint, or one record from a streamed export. For example, [Crossref hosts the Retraction Watch export](https://www.crossref.org/documentation/retrieve-metadata/retraction-watch/) and [an attributed notice record](https://api.crossref.org/v1/works/10.1538/expanim.54.1.r1). Read `message["update-to"]` and select the entry with `source: "retraction-watch"`. For this record use `record-id` as the finding ID, `updated["date-time"]` as its date, and the entry's `DOI` in `papers[0].doi`. Look up that DOI for the original paper title. Use the outer `message.DOI` only for the evidence URL.

```sh
cat packages/contracts/src/findings.ts packages/db/scripts/finding-sources/sources.mjs
sed -n '/^### Add an independent research source/,$p' OPERATIONS.md
```

## Compose

- **Paged API.** Add `packages/db/scripts/finding-sources/<id>.mjs`. Copy the shape of `audit-science.mjs` in that folder. Set `id`, `name`, `methodology` and fixed HTTPS `origin`. Use the importer's `read` for relative paths. Return up to `limit` stable IDs from `list(page, limit, read)` and the matching record from `get(id, read)`.
- **Small snapshot.** In the same folder, follow `duped.mjs`. Use `path` and `parse(text)` to validate and map the export. The importer caps snapshots at 8 MiB and 10,000 findings. Register a paged or snapshot adapter in that folder's `sources.mjs`.
- **Reviewed manifest.** For a sample export, a feed over either limit with no suitable bounded endpoint, or a project with no stable API, write `packages/db/scripts/finding-sources/manifests/<id>.json`. Start with one verified finding. Use the `id`, `name`, `methodology`, `findings` format shown in `OPERATIONS.md`. Leave manifests out of `sources.mjs`. A maintainer can import the reviewed file with the existing CLI.

Use the source's stable finding ID, title, evidence URL and known dates. Use the original paper's title and DOI, PMC ID or PMID when known. In a notice, the notice URL is evidence and the affected paper DOI identifies the paper. Keep the project's stated status. An absent record is not a withdrawal. Follow `incomingFinding` or `findingSnapshot` in `packages/contracts/src/findings.ts`. The importer registers `/projects/<id>`, matches papers, and handles revisions and missing paper imports. Keep the existing route and importer.

## Verify before returning

For a reviewed manifest, compare the saved ID, evidence URL, date and paper identifiers with the official sample before import. When the finding reports on a separate original paper, check that `papers[0]` identifies the original and that a notice DOI has not been used as the finding ID when a stable upstream ID exists. Then run this in the workspace root. The command creates and removes its own PostgreSQL database.

```sh
bash scripts/test-db.sh findings-manifest packages/db/scripts/finding-sources/manifests/<id>.json
```

For an adapter, keep a small sample of the upstream format in the test or fixture. Run `bash scripts/test-db.sh findings-source <id>` to check one batch in a disposable database. Check that a missing detail preserves any prior finding. Report the public sample, the files changed, and the checks that ran. Leave the implementation in the checkout for review.
