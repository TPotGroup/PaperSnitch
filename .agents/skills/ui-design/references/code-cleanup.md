# Code cleanup

Compare your branch with its base, including uncommitted changes. Clean up only what this work introduced. Keep the behaviour the same unless you are fixing a clear bug, and mention that fix.

Remove:

- Comments that restate the code or do not match the style of the file.
- Defensive checks and try/catch blocks on values that types or contracts already guarantee. Keep validation of external input.
- Casts to `any` and other type workarounds.
- Deep nesting that an early return would flatten.
- Wrapper elements, props, variants and helpers with no second use.
- CSS that no longer applies, one-off values that match a token, and copies of a shared component.
- Debug output, unused imports and temporary files.

Prefer small edits to a rewrite. Follow the surrounding file when it differs from your preference. Read the final diff and undo unrelated changes. CI runs the tests. Report what you have not checked.
