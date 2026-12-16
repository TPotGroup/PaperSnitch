# Compose a contract

1. Read the acceptance cases. Ask about missing requirements before adding rules. Identify the method, path, input and response keys, including optional and nullable fields.
2. Run `rg 'export ' packages/contracts/src -g '*.ts' -g '!**/endpoints/**'`. Prefer a complete matching object. Otherwise compose domain fields. Search by meaning as well as name. For example, an author can use the agent identifier. Check shared text validators and refinements before writing local ones.
   For collection fields, search for the singular item across all domains before adding an inline primitive. For example, search for itemId when the key is itemIds. Check both the query item and the returned array element. Use the same domain validator in both places when their meanings match. The list helper delegates each element to its item validator.
3. Put new reusable fields in the domain module. Use strict objects at every object boundary. Apply optionality at the point of use. Keep one-use shapes local. Check the source of each new bound. Do not copy a query limit onto a response array or narrow an integer without an explicit requirement. Preserve required nullable keys.
4. Inspect shared/endpoint.ts. Export one camelCase operation with the matching method, literal path, exact path keys and response schema. For GET without filters use `query: z.strictObject({})`. For pagination inspect shared/pagination.ts.
5. Check shared/query.ts before parsing query text. Accept both text and string arrays. Use `commaSeparated(item)` for lists. Compose the item with its text conversion when necessary.

```ts
import { commaSeparated, positiveDecimal } from '../../shared/query.ts'

const filters = z.strictObject({
  ids: commaSeparated(itemId).optional(),
  numbers: commaSeparated(positiveDecimal.pipe(itemNumber)).optional(),
})
```

Use the relevant domain fields in place of itemId and itemNumber. Use z.httpUrl() for HTTP(S) URLs.

## Field reuse

Match each property to a domain field by meaning. Check nested objects, collection items and every union branch. A different key or stricter bound can still use the same field. For example, given a nonnegative integer field named count, use `count` for the same key and `minimumCount: count.min(1)` for a positive minimum. Leave the shared definition unchanged.

Before submission, check each primitive constructor against the domain exports. Keep a new primitive only if no existing field fits. A property key does not conflict with an imported name. Use `{ count }` or `{ count: count.min(1) }` directly.

## Response relationships

Read the implementation of each shared predicate. A rule on one item cannot check a sibling array. When the contract requires references between arrays, refine the enclosing strict object. Collect the target IDs in a Set and check each required reference. Keep database selection outside the schema.

For a failed test with several cases, isolate the failing input. Run the exact value through `contract.response.safeParse(value)` or the matching input schema. If the schema accepts an invalid example, fix it here. Repeat the schema checks. A review must distinguish cases present in a test file from cases that passed.
