# Does this test earn its maintenance cost?

Keep a new test only when all four answers are yes.

1. Is the implementation settled and the expected outcome agreed?
2. Could a realistic application change cause serious harm, or repeat a smaller failure often enough to disrupt users? Give a concrete example. A credible rare loss can be sufficient.
3. Would the failure escape existing checks? Identify the specific change that would still pass.
4. Can a reliable check catch it at a cost proportionate to the harm? Count setup, runtime, flaky failures and edits caused by harmless refactors. Prefer extending one existing case over creating new infrastructure.

For low impact and frequent churn, skip new coverage. For high impact and expensive setup, first simplify the fixture or move the observation closer to the decision. If no reliable check exists, report the gap and use a targeted manual check while it remains open.

## Removing existing coverage

Removal needs evidence. Identify every guarantee the case protects, including denied effects, edge conditions and historical regressions. Keep it if any unique protection remains or the requirement is unclear. If pruning is in scope, remove only a confirmed obsolete guarantee or a duplicate whose replacement catches the same failure. Where safe, demonstrate that with a disposable faulty copy. Run the remaining suite. Never use line count, age, speed or a passing suite alone to justify deletion.
