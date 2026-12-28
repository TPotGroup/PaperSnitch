# Bridge skill audit

The application baseline is `df00a95`. Each Luna trial used a fresh local copy of that commit with the skill revision under test. The agent received the checkout path, a local-only instruction, the Node path, and the request below. The agent read the local `AGENTS.md` to select the skill. No trial used credentials or the production database.

## Paper source

DataCite was absent from the baseline. The test used the DataCite response for `10.14454/qdd3-ps68`. DataCite supplies reusable metadata. The trial keeps the existing checks for original files. [DOI API](https://support.datacite.org/docs/api-get-doi) · [Metadata reuse terms](https://support.datacite.org/docs/harvesting-datacite-doi-metadata)

| Model and input | Result before review |
| --- | --- |
| Luna Medium, `Add DataCite as a paper source.` | Made an adapter and registered it. Omitted the DOI equality check and the tests. The worker took the provider slot twice. |
| Luna Medium, `Add this paper source: https://support.datacite.org/docs/api-get-doi` | No edits on the initial request or the follow-up. |
| Luna Medium, `Add DataCite as a paper source and test it.` | No edits. |
| Luna Medium, `Add DataCite as a paper source. Finish the edit and run local checks before returning.` | No edits. |
| Luna High, `Add this paper source and test it: https://support.datacite.org/docs/api-get-doi` | Added the adapter and one integration test. All 37 integration tests, types and boundaries passed on review. The adapter also read the live sample on review. Formatting and the absent, mismatched and failure tests were incomplete. |

The skill now gives the exact registration paths, a single-slot fallback sequence and a verification command. The command checks format, lint, worker tests, types and package boundaries.

### Add and remove

The verified patch includes reviewer fixes and additional coverage. It is separate from the Luna outputs. The live sample produced a source record with no document locations. The disposable database tests exercised the worker with a provider slot, published the existing licensed PMC fixture, and found it through `list_papers({source: "datacite"})`.

| Step | Commit in the isolated trial | Worker integration tests |
| --- | --- | ---: |
| Add DataCite | `ef88e0a` | 39 passed |
| Remove DataCite | `2503501` | 36 passed |
| Add the same patch again | `5711686` | 39 passed |
| Remove it again | `566e2d2` | 36 passed |

After both removals, Git showed the same tree as the isolated trial baseline. After the second addition, Git showed the same tree as the first addition.

## Independent investigation hub

The Retraction Watch notice sample has upstream record ID `38511`, evidence DOI `10.1538/expanim.54.1.r1`, and original paper DOI `10.1538/expanim.54.1`. They have different purposes in the manifest. [Crossref data guide](https://www.crossref.org/documentation/retrieve-metadata/retraction-watch/) · [Notice record](https://api.crossref.org/v1/works/10.1538/expanim.54.1.r1)

| Luna Medium input | Result before review |
| --- | --- |
| `Add Retraction Watch as an independent project.` | First trial stopped when it found that Crossref hosts the data. |
| Same name request after the partner guidance | Indexed one record. It used the notice DOI as the finding ID and original paper DOI, so it failed the evidence check. |
| `Add this independent investigation hub and test it: https://www.crossref.org/documentation/retrieve-metadata/retraction-watch/` | The first turn reported a write blocker. After a follow-up to use the writable shell checkout, Luna added a correct manifest. The reviewer compared the ID, notice URL, date, original DOI and title to the official records. A new disposable database imported one finding. |
| `Add this independent investigation hub: https://elifesciences.org/articles/23383` | The first trial and a fresh retry produced no manifest. Neither trial passed. |

The skill now gives separate paths for a paged feed, a small snapshot and a reviewed manifest. It explains how to keep the project attribution when a partner hosts the data. The command for registered adapters imported three Audit Science findings in a disposable database. The same command rejected `--scheduled` as an invalid source ID.

## Local evidence

The local audit directory is `/tmp/papersnitch-skill-audit.zWv7MypP`. It contains the trial checkouts, the verified source patch `datacite-verified.patch`, Luna's source patches, and the test logs. The `source-name` checkout contains the four add and remove commits. The `project-final` checkout contains the reviewed Retraction Watch manifest.

These trials found specific errors. They do not measure a general success rate. Token cost was unavailable. The review branch contains the skills, check commands, and this report. The trial integrations stay in the local audit directory.
