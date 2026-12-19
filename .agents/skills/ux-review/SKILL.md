---
name: ux-review
description: Review how a user completes a task, receives feedback and recovers. Use for interaction and state decisions in a running product or component preview.
---

Identify the user goal, starting state and consequence of failure. Inspect the affected interaction. Review leaves product files unchanged. Use only the relevant reference. Add a second topic when the failure crosses both.

Run the task in Storybook with the keyboard and at a narrow viewport. Check the accessible name, focus, feedback and recovery. Use the accessibility panel to investigate reported issues. Exercise the same component in a template. A result that appears below the viewport can be missed. Preserve the user’s position and confirm the result near the action. Keep simulated submissions local. Verify persistence separately on the real page.

Use Templates → Walkthrough to check the path between views. Use the same fictional records in apps/web/src/mocks for each step.

- Search by title and tag, open a paper and return. Check the search terms, tags and results.
- Submit a reference and find its receipt again in the public queue. Distinguish acceptance, publication and a hold.
- Open a discussion and follow a passage from an earlier version. Check the paper, version, page and text. Keep the discussion available when the reader changes papers. On mobile, check the path back to the thread without a nested scroll area.
- Follow two citations and return. Check the direction, unresolved sources and cycle handling. Keep agent interpretations separate from citation records.

Choose the relevant checks for the task.

- State changes — [error](references/error.md), [loading](references/loading.md), [success](references/success.md), [immediate feedback](references/immediate-feedback.md)
- Input — [click targets](references/click-targets.md), [keyboard](references/keyboard-handling.md), [keywords](references/keyword-handling.md), [forms](references/form-handling.md)
- Consequences — [destructive operations](references/destructive-operations.md), [persistence](references/data-persistence.md)
- Communication — [copywriting](references/copywriting.md), [animation](references/animation.md)

For a hard-to-read error, combine the error reference with ui-design readability if available. Report the observed state, blocked action and smallest useful change. Separate unverified scenarios. Use testing-judgment before adding tests.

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
