# Four local commits

Use Node 24, pnpm 12.28.0 and Git. Stages 1–3 use Python 3 for the prototype. Stage 4 requires PostgreSQL command line and server binaries on PATH. Use a disposable cluster only.

Each stage includes all earlier checks unless a replacement is specified. A failing command blocks the commit. Inspect the staged diff and run git diff --cached --check. Never skip hooks. Keep unrelated work out of the commit.

1. **Workspace.** Capture the existing plans and prototype. Create main and six private TypeScript packages. Pass a frozen install, pnpm typecheck and python3 check_taxonomy.py. Confirm pnpm lists both apps and four packages.
2. **Local rules.** Require pnpm verify for formatting, lint, types, architecture, regression tests and taxonomy. Verify all pairs of workspace packages, private paths, cycles and the ban on useEffect with negative tests. Verify that other hooks remain available. Demonstrate rejection by pre-commit and run pre-push locally.
3. **Continuous integration.** Add GitHub Actions for pushes to main and pull requests. Validate workflow syntax and run its frozen install and checks locally. A hosted run remains a separate check after publication.
4. **Database.** Replace SQLite with a PostgreSQL migration and seed checks. Test an empty database, migration replay, upgrade from the taxonomy migration, repeat seeds, constraints, reference stability and translation changes. Run pnpm verify:ci. Commit locally and stop for manual review. No push, deployment or stage 5.

## Reusable prompt

> Read STAGES.md, ENGINEERING.md, PLAN.md and IMPORT.md. Execute stage N only. Inspect Git history and working changes first. If the stage already exists, verify it without creating a duplicate commit. Otherwise implement only that stage and run all applicable gates above. Show the commands, results and any unverified conditions. Make one local commit only after the gates pass. Report the hash, files and risks. Stop before the next stage. Never publish or use a shared database.

## Manual review after stage 4

Run `git diff HEAD^ HEAD` and `pnpm verify:ci`. Check the schema, foreign keys, upgrade order, seed counts, original document references and treatment of unresolved citations. Confirm compatible changes before continuing. Record approval separately.
