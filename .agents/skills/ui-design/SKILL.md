---
name: ui-design
description: Inspect or refine rendered visual design, hierarchy and readability. Use for visual choices in a component or screen. Use design-ideation when the user wants alternative directions.
---

Keep PaperSnitch clean and academic. Use descriptive headings without eyebrow labels. Evaluate purple accents with the actual reading surface. Use the selected E.2 Eclipse mark from apps/web/src/ui/brand/logos/eclipse.svg. Avoid character mascots. Compare the mark at small sizes and on light and dark backgrounds.

Establish the intended impression and primary action. Inspect the actual rendered state. Review alone leaves files unchanged. Compare with existing components only when the user asks for consistency or chooses a matching direction. A new visual direction can still use the native toolkit.

Use pnpm storybook from the repository root. Check the isolated story and its template with the same theme. Compare variants with the same content and viewport. Check the shortest and longest realistic labels, including unbroken identifiers. At narrow widths, keep each status visually associated with its reference. Inspect changes to shared tokens across affected stories.

Keep a direct story link and viewport for each option. After review, record reusable decisions in the relevant reference. Keep provisional preferences in the story until the user selects a direction.

Load only the relevant topic.

- [Hierarchy](references/hierarchy.md) and [readability](references/readability.md)
- [Colours](references/colours.md) and [rounded corners](references/rounded-corners.md)
- [Animation](references/animation.md) and [visual character](references/vibe.md)

Record the state and viewport with any useful screenshot. Use representative content without private data. Identify the visible issue and its impact. Distinguish taste from task failure. Use ux-review for interaction consequences and testing-judgment before adding tests.

## Review the rendered page

Compare the same paper in Folio and Folio Dark. Inspect the isolated control and the complete page at 320, 375, 768, 1024, 1440 and 1920 CSS pixels. Record the story, theme, width and state. At each width identify the page subject and primary action before scrolling. Check that headings, body text and controls follow the same start lines and spacing scale. Inspect compact rows as well as reading sections. Show the selected version and page next to the evidence. Keep agent interpretations visually separate from source records.

Use the shared serif for headings and reading, the sans serif for controls and metadata, and monospace for code. Aim for 45 to 75 characters per line on wide reading surfaces. Check one long title, an unbroken DOI, an equation, a table and a nested reply. Only the wide content may scroll horizontally. Check contrast against each rendered surface. Require 4.5:1 for normal text and 3:1 for large text and essential control boundaries. Check the focus ring at panel edges. Report a visual defect with a screenshot and the affected task. Use ux-review to verify how the control works.
