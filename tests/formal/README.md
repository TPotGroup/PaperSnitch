# Bounded verification with TLA-ts

Run `pnpm test:formal` from the repository root. The command checks the types and runs every `tests/formal/*.tla.ts` file with the pinned local checker. It requires no network access after installation.

The pre-push hook runs `pnpm verify:push`, which includes this command. The Verify workflow runs the same checks through `pnpm verify:ci` and `pnpm verify`. A nonzero exit stops the run. Read the first failing invariant and its numbered states in the log. To repeat one check, run `pnpm exec tla tests/formal/concurrent.tla.ts -noTE -strictThrows`.

TLA-ts assigns every value in the declared domain to each uninitialized top-level variable. The TypeScript assertion in `let value!: 0 | 1` leaves both initial values available. Check the reported state counts and any skipped exports when changing a model.

## Checks that call project functions

| Model | Inputs | Required result |
| --- | --- | --- |
| artifact | Two lengths for each of three records, two owners and two digests | Require consistent byte counts, identity and digest. |
| citation-history | Two checks, zero to two earlier checks and both display orders | Change the stamp when the history changes. Preserve it when only the order changes. |
| tag-query | Six tag IDs with optional second tag | Keep commas and JSON-like text inside a single ID. |
| document | Four licence strings and four flags | Accept only eligible documents with attribution and evidence. |
| formula | Two formula types with optional alternative text and TeX | Use the available text in the expected order. |
| links | Two IDs with optional reply and finding IDs | Generate the expected message, finding and request URLs. |
| merge | Two DOI values and three metadata flags | Reject conflicting IDs and preserve field sources. |
| result-view | Three query states and two data values | Select retry, loading or the original data. |
| version | Four candidate versions, four prior values and an optional second prior version | Accept only a later revision of the same paper. |

## Separate models

Keep these models in sync with the implementation. The storage regression tests in `tests/follow-storage.test.mjs` also run the application functions with Node's Web Locks and simulated storage.

| Model | Scope | Required result |
| --- | --- | --- |
| analytics | Two tabs, delayed events and storage read failures | Respect the saved choice before the other tab receives the event. |
| claim-cursor | Two ordered claims and one new comparison | Resolve an old cursor to the same passage while the order stays fixed. |
| impact-page | A passage or one of three comparisons on two pages | Continue until the page contains the selected comparison. |
| shortlist | One saved passage, a second save and storage failures | Preserve the original passage when a read or write fails. |
| baseline | Two subscriptions to one target, equal or different timestamps, one delayed response and a manual read | The old response cannot change the new read history. |
| bytes | A limit of three units, four declared sizes and chunks of zero to four units | Never forward more than the limit. |
| concurrent | Two tabs each add one entry to one list | Keep both entries after both writes finish. |
| lease | One import job with up to three attempts, expiry and retries | Respect the attempt limit and the active lease. |
| search | One saved search, two claims and two overlapping pages | Keep the cursor and queued jobs consistent. |
| tracking-read | One import and one question with possible read, validation and write failures | Preserve the original import. |

The browser regressions in `tests/browser-state.test.mjs` exercise storage, consent, tags, artifact metadata and the read stamp. The PostgreSQL regressions in `tests/database/list-links.test.mjs` check historical claim IDs and page boundaries.

The models assume unique subscription IDs, a common exclusive lock for each list, atomic database transactions and discrete time steps. The checks cover safety within the stated bounds. They do not establish eventual progress or cover browser crashes and older clients.
