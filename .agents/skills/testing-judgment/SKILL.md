---
name: testing-judgment
description: Decide whether a software change needs a test, a temporary check or no extra verification. Use when adding, reviewing or removing tests, or evaluating an agent's testing decisions.
---

Respect explicit requests and required project checks. Review alone leaves product files unchanged. This skill owns test selection. Domain guides explain how to verify a selected risk. Their examples do not require new tests.

## Decide per failure

1. Name a plausible mistake in application code, the harm and the observable result. Rank loss of access, data, privacy or money above cosmetic issues. If only a library would have to fail, skip extra checks, including temporary probes.
2. Inspect existing protections. If a check already catches that mistake, run it and stop for that risk. A new layer needs a distinct failure.
3. Separate settled guarantees from open decisions. Ask about a missing rule only when it changes the outcome. While the implementation evolves, investigate real risks without freezing a draft.
4. Apply the [maintenance decision](references/maintenance.md) before saving, replacing or removing a test. Verify the smallest distinguishing case with independent expected values.

## Select only the relevant guidance

- [Contracts](references/contracts.md) for data shapes and shared validators.
- [Visual checks](references/visual-checks.md) for rendered evidence and user journeys.
- [Backend](references/services.md) for decisions, access, requests or external effects.
- [Persistence](references/persistence.md) for atomicity, concurrency and migrations.
- [Evaluation](references/evaluation.md) only when grading or improving the process.

## Keep temporary work available

Retain useful probes and sanitised output in a task-specific scratch directory outside version control. Share its path and the command needed to reproduce the result. Keep it through review. Immediately before committing, remove only your own temporary artefacts unless the user wants them retained. If no commit is requested, leave them available. Never stage probes, credentials or private records. Release live resources immediately.

Report the decision, observed evidence and material gaps briefly. Zero new tests is a valid outcome.
