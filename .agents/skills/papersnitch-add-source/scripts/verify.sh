#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/../../../.."
node_modules/.bin/prettier --check .
node_modules/.bin/eslint . --max-warnings 0
node_modules/.bin/bun --no-env-file test tests/integration/prepare-paper.test.mjs
for project in . packages/db apps/api apps/worker apps/web; do
  node_modules/.bin/tsc -p "$project" --noEmit
done
node scripts/boundaries.mjs
printf '%s\n' 'Paper source format, lint, tests, types and boundaries passed.'
