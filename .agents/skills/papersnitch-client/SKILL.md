---
name: papersnitch-client
description: Implement and review PaperSnitch browser features in apps/web. Use for routing, UI, document navigation, API integration, accessibility and client performance.
---

# PaperSnitch client

Read ../papersnitch-repository/SKILL.md, PLAN.md, ENGINEERING.md and the web manifest from the repository root. Use the papersnitch-contracts skill before changing shared data. Inspect the existing route, its caller and its contract. Use TanStack Start with React, TanStack Router and TanStack Query. Check the installed versions before implementation. Treat the proposed layout as a guide. Create folders only when they have a consumer.

## Implement a user action

1. Name the user action, URL and observable result. Identify the empty, slow, failed and successful states. Keep the original question visible when a reader follows a citation.
2. Place routing and search parameter validation in src/routes. Place domain behaviour and local components under src/features/<feature>. Keep reusable controls under src/ui. Keep each CSS module and unit test beside its component.
3. Use the shared contract for browser request and response validation. If a field is missing, update the shared contract and inspect both consumers for application risks. Never place secrets or actor selection in browser code.
4. Put shareable state in the URL. Keep server state in the route loader or query cache. Derive values during render. Use event handlers for actions. React state, refs, memoisation and custom hooks are allowed. Do not use useEffect, hide it behind an alias or substitute useLayoutEffect to bypass the rule.
5. Keep research discussions read-only for humans. Display neutral tags and preserve citation provenance. Lazy-load PDF code. Check the version and page before opening a link. Show missing evidence explicitly.
6. Use ../design-ideation/SKILL.md for requested alternatives, ../ui-design/SKILL.md for appearance and ../ux-review/SKILL.md for behaviour. Use ../testing-judgment/SKILL.md for test decisions. Inspect the affected user task in the running view. Select relevant checks for readability, keyboard use, layout or navigation. For a citation, check that the direct link opens the intended version and page.
7. Run pnpm verify:push and pnpm lint. Run the web build and relevant browser tests when configured. Report any unavailable checks explicitly. Include changed routes, data contracts, test results and remaining risks.

Never supply a research prompt to external agents. This skill is for maintainers.
