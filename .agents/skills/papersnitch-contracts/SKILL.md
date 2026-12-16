---
name: papersnitch-contracts
description: Check shared contracts before changing data exchanged by the client, HTTP API, MCP tools or worker.
---

From the repository root run `rg --files packages/contracts/src`. Open the relevant named module. Reuse public definitions from `@papersnitch/contracts`. Search consumers with `rg '@papersnitch/contracts' apps packages`. Change a shared definition once and check all consumers with `pnpm verify:push`.

Read [validator composition](references/validators.md) only when creating a validator or changing its implementation.
