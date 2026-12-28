#!/bin/bash
set -euo pipefail
export PATH="$(pg_config --bindir):$PATH"
unset PGSERVICE PGHOSTADDR PGOPTIONS
dir=$(mktemp -d /tmp/ps-db.XXXXXXXX)
trap 'pg_ctl -D "$dir/data" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$dir"' EXIT
export PGHOST="$dir" PGUSER=ps_test PGDATABASE=postgres PGPORT=5432
initdb -D "$dir/data" -U "$PGUSER" -A trust --no-locale -E UTF8 >/dev/null
pg_ctl -D "$dir/data" -l "$dir/log" -o "-h '' -k $dir" -w start || { cat "$dir/log"; exit 1; }
sql() { psql -X -q -v ON_ERROR_STOP=1 "$@"; }
export DATABASE_URL="postgresql://ps_test@localhost:5432/postgres?host=$dir"
node packages/db/migrate.mjs
node packages/db/migrate.mjs
sql -f packages/db/seed.sql
sql -f packages/db/seed.sql
if [[ "${1:-}" == findings-manifest ]]; then
  if [[ $# != 2 || ! -f "$2" ]]; then
    echo "Supply one reviewed findings manifest file." >&2
    exit 2
  fi
  node packages/db/scripts/import-finding-manifest.mjs "$2"
  exit
fi
if [[ "${1:-}" == findings-source ]]; then
  if [[ $# != 2 || -z "$2" ]]; then
    echo "Supply one findings source ID." >&2
    exit 2
  fi
  node packages/db/scripts/import-findings.mjs -- "$2"
  exit
fi
if [[ "${1:-}" == browser ]]; then
  node_modules/.bin/bun --no-env-file test --timeout 90000 tests/browser/application.test.mjs
  exit
fi
(cd packages/db && node --import tsx --test "../../tests/database/*.test.mjs")
for suite in imports finding_imports versions bulk requests accounts; do
  database="ps_${suite}_test"
  createdb -T postgres "$database"
  DATABASE_URL="postgresql://ps_test@localhost:5432/$database?host=$dir" node_modules/.bin/bun --no-env-file test --timeout 20000 "tests/runtime/$suite.test.mjs"
done
sql -f tests/database.sql
echo "Database checks passed"
