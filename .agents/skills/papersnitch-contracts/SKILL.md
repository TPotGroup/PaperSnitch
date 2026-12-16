---
name: papersnitch-contracts
description: Create, edit or review shared Zod fields, validators and HTTP contracts in packages/contracts.
---

## Inspect before editing

Work from the assigned workspace root. Git is optional. Run this first.

```sh
cat .agents/skills/papersnitch-contracts/references/validators.md
cat packages/contracts/public.ts packages/contracts/src/*.ts packages/contracts/src/shared/*.ts
```

For a new operation, add only its file and one named export in packages/contracts/public.ts unless a new domain field is needed. Never replace a domain file or weaken a field to make an example pass. Preserve existing exports. For edits, read the current file and retain unrelated definitions. Ask about ambiguous requirements.

## Compose

- Use `packages/contracts/src/endpoints/<plural-domain>/<verb-noun>.ts` and direct relative .ts imports. Use original names and shorthand. Only a name collision permits an alias.
- Reuse complete objects. Extend existing fields for stricter constraints. Check each primitive in nested objects and union branches.
- GET always has a strict query, even when empty. Use `commaSeparated(positiveDecimal.pipe(field))` for positive integer lists and `commaSeparated(field)` for string lists.
- Apply relationships to the enclosing object. For references between arrays, check each ID against the target IDs.

## Verify before returning

Run the following command with your Bun assertions. Replace the example export and values with actual cases. Exercise every changed input and response. Use valid individual fields to test an invalid relationship. Check defaults, parsed values and rejection of extra keys.

```sh
bash .agents/skills/papersnitch-contracts/scripts/verify.sh <<'TS'
import assert from 'node:assert/strict'
import { operation } from './packages/contracts/public.ts'
assert.deepEqual(operation.query.parse(input), expected)
assert.equal(operation.query.safeParse(invalid).success, false)
TS
```

This command runs Bun, formatting, lint and TypeScript independently. Require all four to pass. Use Prettier --write on changed files for formatting errors. Fix failures and repeat. Report the valid and invalid cases and all four results.
