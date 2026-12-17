---
name: ux-review
description: Review how a user completes a task, receives feedback and recovers. Use for interaction and state decisions in a running product or component preview.
---

Identify the user goal, starting state and consequence of failure. Inspect the affected interaction. Review leaves product files unchanged. Use only the relevant reference. Add a second topic when the failure crosses both.

- State changes — [error](references/error.md), [loading](references/loading.md), [success](references/success.md), [immediate feedback](references/immediate-feedback.md)
- Input — [click targets](references/click-targets.md), [keyboard](references/keyboard-handling.md), [keywords](references/keyword-handling.md), [forms](references/form-handling.md)
- Consequences — [destructive operations](references/destructive-operations.md), [persistence](references/data-persistence.md)
- Communication — [copywriting](references/copywriting.md), [animation](references/animation.md)

For a hard-to-read error, combine the error reference with ui-design readability if available. Report the observed state, blocked action and smallest useful change. Separate unverified scenarios. Use testing-judgment before adding tests.
