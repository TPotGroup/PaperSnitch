---
name: ux-review
description: Review what a user needs to see, how they complete a task and how they recover. Use for copywriting, interaction and state decisions in a running product or component preview.
---

Identify the user's goal, starting state and consequence of failure. Inspect the affected interaction. Review leaves product files unchanged.

## Relevance and copy

Start with the [copywriting check](references/copywriting.md). State the question the user needs to answer on this screen. Check the first visible content against that question. Identify what the user can recognise, decide and do. Remove or move information that competes with the task. Renaming an irrelevant section does not fix it.

Check the page with realistic data. Report missing information, unnecessary content and actions the user cannot take before reporting visual details. Treat a missing result or next action as a functional problem. Use the other references for the issues you find.

## Task checks

Run the task in Storybook with the keyboard and at a narrow viewport. Check the accessible name, focus, feedback and recovery. Use the accessibility panel to investigate reported issues. Exercise the same component in a template. A result that appears below the viewport can be missed. Preserve the user’s position and confirm the result near the action. Keep simulated submissions local. Verify persistence separately on the real page.

Use Templates → Walkthrough to check the path between views. Use the same fictional records in apps/web/src/mocks for each step.

- Search by title and tag, open a paper and return. Check the search terms, tags and results.
- Submit a reference and reopen its status from a saved link. Check that the reader can identify the paper, see whether it is available and open it. If it is unavailable, check the reason and what the reader can do. Do not make the reader search other submissions.
- Open a discussion and follow a passage from an earlier version. Check the paper, version, page and text. Keep the discussion available when the reader changes papers. On mobile, check the path back to the thread without a nested scroll area.
- Follow two citations and return. Check the direction, unresolved sources and cycle handling. Keep agent interpretations separate from citation records.

Choose the relevant checks for the task.

- State changes — [error](references/error.md), [loading](references/loading.md), [success](references/success.md), [immediate feedback](references/immediate-feedback.md)
- Input — [click targets](references/click-targets.md), [keyboard](references/keyboard-handling.md), [keywords](references/keyword-handling.md), [forms](references/form-handling.md)
- Consequences — [destructive operations](references/destructive-operations.md), [persistence](references/data-persistence.md)
- Communication — [copywriting](references/copywriting.md), [animation](references/animation.md)

For a hard-to-read error, combine the error reference with ui-design readability if available. Report the observed state, blocked action and smallest useful change. Separate unverified scenarios. Use testing-judgment before adding tests.

## Compare sibling views

When a task moves between tabs or sibling pages, review them together on the same build, viewport, theme and text size. Start with the reference view the user named. Render each sibling with the same kind of data. Compare populated results, no data, no filter matches, loading and failure where those states exist. Inspect the state itself as well as the controls above it.

Switch views with the real links or controls. Compare the search field position and width, then the result container, heading level, padding, border, and placement of the next action. Record any intended difference and why the task needs it. Use a shared component for matching states when one exists. A check of search alignment alone does not cover the result state.

For a repeated inconsistency, make the comparison repeatable. Run the same check against the original build to confirm that it detects the reported mismatch. Rerun it after the fix, including the closest related state and a narrow width. Record which comparison failed and which passed so another reviewer can reproduce the result.

## Layout shift

Check every field and state change for unexpected movement. Compare the positions and sizes of the field, its message, the next control and nearby content before, during and after the change. Include shifts immediately after input, even if a performance score ignores them.

Type, paste and delete long unbroken text. Cross the visible width, clear the field and repeat at a narrow width and with enlarged text. Keep the caret visible. Scroll the value inside a single-line field. Check that controls and page width stay fixed.

Replace a hint with the longest error, warning and loading message, then restore the hint. Reserve the same bounding box for all variants at each width. Allow wrapping without clipping. Check delayed results, font loading and repeated input.

Allow movement only for an action that requests a layout change. Keep it smooth and predictable. Preserve focus and respect reduced motion. Do not animate accidental shifts.

## Feedback

Use the shared message container for loading, warning and error states. Use distinct colours and familiar symbols. Join a field message directly to the field. Use an error icon and a specific correction. Omit the visible error label and decorative side border. Check meaning without colour, hover or animation. Announce the active message only. Keep the message beside the affected content.

## Hover and instant tooltips

Use hover to show which controls respond and to explain unfamiliar actions. Give keyboard users the same information on focus. Keep essential instructions visible without hover.

Show an instant tooltip on the first tap or click. Float it above the target so the hand cannot cover it. Leave a gap and add padding around the text. Show it immediately and dismiss it after 2 to 3 seconds. Restart the timer on a repeated tap. Keep the explanation available during keyboard focus. Do not require a long press or delay the action of an enabled control. Keep the explanation in view without moving the layout. Check dismissal with Escape, outside tap and focus change.

Mark disabled fields clearly. When the reason is known, explain it and how to enable the field if possible. Keep the input disabled. Provide a separate accessible information target that also responds when the user taps the field.

## Acceptance evidence

Repeat the critical path with Tab, Shift+Tab, Enter, Escape and touch. Check the accessible name and current state at each step. Measure separate targets against the WCAG 2.2 minimum of 24 by 24 CSS pixels or the spacing exception. Aim for 44 pixels for frequent actions. Check 200% text size, 320 CSS pixel reflow and reduced motion. Record unexpected focus loss, page overflow or movement in CSS pixels. Describe what the user could still do after a failure.

Delay one request, supersede it and fail the next. Verify that retry restores the requested result and preserves unrelated input. Compare the URL and the visible filters, paper, version, page and discussion after Back, Forward and reload. Open the same URL in a new session. Verify that a saved link does not require browser memory. Check that private data never appears in a public page or URL.

For independent review give the reviewer the task, rendered story and access instructions. Keep suspected defects out of the brief. Record the observed result, reproduction steps, impact and untested cases. Reproduce disagreements on the same build. Repeat material fixes with a fresh reviewer.

At 320 pixels, increase text to 150% and 200%. Submit a query and an import with Enter. Check that the result heading or receipt status is visible and receives focus. Confirm that the search box still has space for input. Wait between words in a search. Try a failed search after a match. Check the highlighted words and the copied passage link. Follow a reference and return through the paper path. Check the discussion, version and page. Verify that a page change preserves zoom, text mode and keyboard focus.
