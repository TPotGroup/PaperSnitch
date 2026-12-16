# Create or edit a contract validator

Use this guide for implementation changes. Start with the smallest field that has a stable meaning.

1. Search for the field, its constraints and its consumers. Use `rg -n 'pageNumber|PageRange' packages/contracts apps packages/core` with the names from the change. Inspect re-exports before adding a definition.
2. Define each field validator once in its owning domain. Keep its format, bounds and normalisation together. Reuse a field only when its meaning and constraints match. A PDF page number and a result count can have different rules.
3. Build small objects from those validators. Reuse the objects in larger contracts, arrays and variants. Apply optionality and defaults where the containing contract requires them. Put rules involving several fields on the smallest object that contains them all.
4. Infer public TypeScript types from the schemas. Export public schemas and types through packages/contracts/src/index.ts. Keep private helpers local. Do not copy field rules into Elysia, MCP, client forms or worker code.
5. For edits, inspect every consumer before changing a shared field. If only one operation needs a narrower rule, derive a specialised validator from the existing one. Check compatibility with previously accepted inputs and stored jobs.
6. Test field boundaries, invalid combinations and nested use. Test the same fixture in affected consumers. Run `pnpm verify:push` and the relevant validator tests. Report any missing coverage.

## Example with Zod

This example illustrates the composition order. Add definitions only for a real consumer.

```ts
const pageNumber = z.number().int().positive()

const pageRange = z.object({
  firstPage: pageNumber,
  lastPage: pageNumber,
}).refine(range => range.firstPage <= range.lastPage, {
  message: 'The last page must follow or equal the first page.',
  path: ['lastPage'],
})

const selection = z.object({
  ranges: z.array(pageRange).min(1),
  focusPage: pageNumber.optional(),
})

type Selection = z.infer<typeof selection>
```

Accept page 1 and a single-page range. Reject zero, fractions and a reversed range inside the array. Check page existence against the selected document version in core. Keep database access, authorisation and server identity out of public validators.
