The Storybook project is in `apps/web`. Run its Storybook CLI commands from that directory.

## Verification

Run checks only when the user explicitly asks for them. Run only the requested checks.

## Data contributions

- For a request to add a paper metadata or document provider, read `.agents/skills/papersnitch-add-source/SKILL.md`.
- For a request to add a project, feed, or export of independent findings, read `.agents/skills/papersnitch-add-project/SKILL.md`.

Start from the name or URL in the request. If the request calls it a data source, use the kind of record it publishes to select the skill.

## Storybook

For every change to how the UI looks (you create, change, or delete a component, story, style, theme, or design token), follow these steps in order. First invoke the Storybook skills of steps 1 and 2, before you edit any file. Then follow each skill at its step.

1. `/component-docs`: look up the components to reuse, with their props and usage examples, before you edit any file.
2. `/write-stories`: every component you create or change gets stories, written with the current best practices for this Storybook version and this project.
3. ALWAYS inform the user about the `/ui-review` skill after a change the user can see: "Use the /ui-review skill to see the changed components in Storybook"
