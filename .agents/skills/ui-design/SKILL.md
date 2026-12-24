---
name: ui-design
description: Design, build, inspect or refine PaperSnitch interfaces. Use for visual choices, hierarchy, readability and interface copy in a component or screen, and to remove generic AI patterns from UI design, text or code. Use design-ideation when the user wants alternative directions.
---

Keep PaperSnitch clean and academic. Use descriptive headings without eyebrow labels. Evaluate purple accents with the actual reading surface. Use the selected E.2 Eclipse mark from apps/web/src/ui/brand/logos/eclipse.svg. Avoid character mascots. Compare the mark at small sizes and on light and dark backgrounds.

Establish the intended impression and primary action. Inspect the actual rendered state. Review alone leaves files unchanged. Compare with existing components only when the user asks for consistency or chooses a matching direction. A new visual direction can still use the native toolkit.

Use pnpm storybook from the repository root. Check the isolated story and its template with the same theme. Compare variants with the same content and viewport. Check the shortest and longest realistic labels, including unbroken identifiers. At narrow widths, keep each status visually associated with its reference. Inspect changes to shared tokens across affected stories.

Keep a direct story link and viewport for each option. After review, record reusable decisions in the relevant reference. Keep provisional preferences in the story until the user selects a direction.

## Work in this order

1. Name what the reader came to do. On the home page they decide whether to use PaperSnitch. In the library, imports and requests they complete a task. In the reader and discussions they work to understand a paper. Let task and reading screens stay predictable. Save expression for the home page.
2. Decide whether this is a refinement or a redesign. A refinement keeps the identity, behaviour, facts and everything outside the request. If the concept is wrong, say so and ask before replacing it.
3. Cut before you add. Remove repeated information, competing actions and containers that spacing could replace. Keep what a reader needs to decide, act or recover.
4. Reuse the shared components and theme tokens. When something looks off, find out whether a token is missing, a shared component was bypassed, the flow differs from its neighbours or one value is wrong. Fix that cause.
5. Read [generic patterns](references/generic-patterns.md) before you draw a new layout and again on the rendered result.
6. Edit every visible string with [interface copy](references/interface-copy.md).
7. Fix problems in this order: blocked tasks and misleading states, missing states, hierarchy and narrow layouts, visual consistency, then code.
8. Finish with [code cleanup](references/code-cleanup.md) on your own diff.

A request from the user and the PaperSnitch choices in this skill override the general rules in the references. Your own habit does not.

## References

Load only the relevant topic.

- [Generic patterns](references/generic-patterns.md), [interface copy](references/interface-copy.md) and [code cleanup](references/code-cleanup.md)
- [Hierarchy](references/hierarchy.md) and [readability](references/readability.md)
- [Colours](references/colours.md) and [rounded corners](references/rounded-corners.md)
- [Animation](references/animation.md) and [visual character](references/vibe.md)

Record the state and viewport with any useful screenshot. Use representative content without private data. Identify the visible issue and its impact. Distinguish taste from task failure. Use ux-review for interaction consequences and testing-judgment before adding tests.

## Review the rendered page

Compare the same paper in Folio and Folio Dark. Inspect the isolated control and the complete page at 320, 375, 768, 1024, 1440 and 1920 CSS pixels. Record the story, theme, width and state. At each width identify the page subject and primary action before scrolling. Check that headings, body text and controls follow the same start lines and spacing scale. Inspect compact rows as well as reading sections. Show the selected version and page next to the evidence. Keep agent interpretations visually separate from source records.

Use the shared serif for headings and reading, the sans serif for controls and metadata, and monospace for code. Aim for 45 to 75 characters per line on wide reading surfaces. Check one long title, an unbroken DOI, an equation, a table and a nested reply. Only the wide content may scroll horizontally. Check contrast against each rendered surface. Require 4.5:1 for normal text and 3:1 for large text and essential control boundaries. Check the focus ring at panel edges. Report a visual defect with a screenshot and the affected task. Use ux-review to verify how the control works.
