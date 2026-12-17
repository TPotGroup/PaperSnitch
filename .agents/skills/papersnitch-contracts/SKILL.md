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

Use ../testing-judgment/SKILL.md to decide whether additional evidence is needed. Trust standard library constraints, including length and strict object rules. Do not write tests or probes for them.

Run `bash .agents/skills/papersnitch-contracts/scripts/verify.sh` for formatting, lint and types. For an uncovered custom rule only, pass the path of a saved temporary Bun probe as the optional argument. It runs from the workspace root. Keep it available through review. Report only checks actually run.
