# Paper import contract v1

The application owns the import process. A provider owns the details of its external format. The same paper can have several source records. One source can supply a citation, another a classification, and another a PDF.

## Implementation status

The [endpoint contract](packages/contracts/src/endpoints/imports/propose-paper.ts) and [core operation](packages/core/src/operations/imports/propose-paper.ts) share request and receipt validation. The HTTP import routes are pending. The API will supply the authenticated actor and web channel. The [status operation](packages/core/src/operations/imports/get-import-status.ts) checks ownership before it returns the public receipt. Missing and inaccessible jobs raise the same core error. Tests use injected functions. Provider lookup and persistent jobs are pending.

The pilot accepts PMC identifiers such as PMC123 and article links on https://pmc.ncbi.nlm.nih.gov/articles/PMC123/. It accepts DOI strings such as 10.1234/example and links on https://doi.org/10.1234/example. The [reference validator](packages/contracts/src/import.ts) converts these inputs to uppercase PMC identifiers or lowercase DOIs. It accepts a limited DOI character set and rejects query strings and fragments. These checks do not confirm that a paper exists.

## Bridge

PaperImporter accepts a server-built request and queues the import. The worker selects a PaperSource from the provider registry. Interactive and background imports use the same operation. The caller never parses a provider response.

```ts
import type { ImportReceipt as Receipt } from '@papersnitch/contracts'
import type { importOne, ImportRequest as RequestV1 } from '@papersnitch/core'
interface PaperImporter {
  importOne: typeof importOne
  status(actorId: string, jobId: string): Promise<Receipt>
}
type Term = { vocabulary: string; key: string; originalLabel: string }
type Location = { url: string; version?: string; licence?: string; evidenceUrl?: string }
type CitationV1 = {
  entry: string
  referenceNumber?: string
  doi?: string
  sourcePage?: number
}
type RecordV1 = {
  source: string; recordId: string; sourceUrl: string; retrievedAt: string
  ids: Partial<Record<"doi" | "pmcid" | "pmid" | "arxiv" | "openalex", string>>
  title?: string; authors?: string[]; published?: string; journal?: string
  citations?: CitationV1[]
  abstract?: string; terms: Term[]; locations: Location[]
}
interface PaperSource<Raw> {
  extract(ref: string): Promise<Raw>
  transform(raw: Raw): RecordV1
  search?(query: string, cursor?: string): Promise<{refs: string[]; next?: string}>
}
interface Library {
  load(records: RecordV1[], request: RequestV1): Promise<Receipt>
}
```

A missing field means unknown. Keep partial records for enrichment. Do not overwrite known data with blanks. Store field provenance and record IDs. Do not assume all sources support search, tags or downloads.

## Provider guide

| Provider | Extract | Use |
| --- | --- | --- |
| [PMC](https://pmc.ncbi.nlm.nih.gov/tools/cloud/) | PMCID, article XML, [keyword groups](https://jats.nlm.nih.gov/archiving/tag-library/1.2/chapter/tag-keywords.html), PDF if available | Original document and keyword labels |
| [Crossref](https://www.crossref.org/documentation/retrieve-metadata/rest-api/) | DOI, title, author, container-title, published | Citation lookup. Do not depend on subjects |
| [OpenAlex](https://help.openalex.org/data/works/) | Work ID, DOI, topics, keywords, locations | Enrich by identifier. Map stable topic IDs after checking them |
| [arXiv](https://arxiv.org/category_taxonomy) | Versioned arXiv ID and category codes | Keep all categories. Distinguish preprints from journal editions |
| [Europe PMC](https://europepmc.org/doc/EBI_Europe_PMC_Web_Service_Reference.pdf) | Source plus record ID, MeSH descriptor names when present | Keep controlled terms separate from free keywords |
| [Unpaywall](https://unpaywall.org/data-format) | DOI, OA locations, version and licence per location | Find candidate copies. Do not infer subject or reuse rights from access alone |

## Transform and load

1. Derive actor and channel on the server. Accept approved identifiers or HTTPS links only. Parse a known identifier and use a configured provider endpoint. Check download and redirect destinations against the approved hosts. Reject unknown inputs. Keep unrestricted file uploads outside this flow.
2. Resolve and enrich by exact identifiers. Start with PMC and Crossref. If no terms match, try available enrichment by DOI. Keep weak title matches separate. Hold conflicting identifiers for review.
3. Use pnpm db:migrate with a selected development database during setup. Load categories.csv, tags.csv and mappings.csv in that order. Read a blank category as NULL. Match source + vocabulary + key. Preserve code case. For label keys use Unicode NFC, trim, collapse spaces and case-fold. Keep original labels. For a coded term retain its ID and use the label fallback only when no code mapping exists.
4. Combine distinct tags and categories across linked records. A topic implies its parent category. A design does not. Leave unknown terms in resolved_terms with a null target. Never display raw terms as public tags. Group unknowns by frequency. A mapping change updates the view for all matching records. Keep manual overrides separate. A missing tag does not block publication.
5. For the pilot, publish original journal PDFs only when [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) and any material exclusions have been checked. Keep attribution, source, notices and licence with each version. Hold unclear rights or missing files. Do not transfer licence evidence across versions.
6. Store the unchanged PDF by hash. Extract text locally by page. Enforce unique source IDs and version hashes per paper. In one transaction link records, terms and versions to the paper and create its board only if absent. Concurrent retries return the existing paper. A new version preserves old page references.
7. Return a receipt. Report invalid links immediately. Retry transient errors with bounded backoff. Group persistent errors for the curator. A proposal adds no question, accusation or research instructions.

## Delivery order

- A. Website and MCP call importOne. The public input is ref only. Return a job ID and support get_import_status for the submitting agent. Test two simultaneous submissions for the same article, a missing licence and a new version.
- B. Feed each CSV ref through importOne. Save row receipts. Retry failed rows only.
- C. Run saved searches from cron. Queue each result through importOne. Save the cursor after durable enqueue. Prevent overlapping runs, respect provider limits and cap each batch. Run a periodic retry worker and send the curator a digest of exceptions.

The source guide and mappings are starting points. Test each adapter against actual provider records before enabling it. No provider or schedule is active yet.


## Bibliographic references

Use reference lists when a source supplies them. A missing list means unknown coverage. Retain each entry with its source record and citing version if known. Resolve exact identifiers to existing papers and retry unresolved identifiers when new papers arrive. Keep citations with uncertain versions at record level until the version is known. Deduplicate repeated entries within the same source version. Support reverse lookup by cited paper. Importing a citation does not assert that a conclusion depends on the cited work. See [the product plan](PLAN.md) for agent analyses.
