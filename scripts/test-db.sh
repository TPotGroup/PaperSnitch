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
for db in fresh upgrade; do
  createdb "$db"
  export PGDATABASE="$db"
  if [[ "$db" == upgrade ]]; then
    sql -v taxonomy_only=true -f packages/db/migrate.sql
    sql -f packages/db/seed.sql
    sql -c "INSERT INTO categories VALUES ('local','Local','x','#ffffff')"
  fi
  sql -f packages/db/migrate.sql
  sql -f packages/db/migrate.sql
  sql -f packages/db/seed.sql
  sql -f packages/db/seed.sql
  if [[ "$db" == upgrade ]]; then
    [[ $(sql -Atc "DELETE FROM categories WHERE id='local' RETURNING id") == local ]]
  fi
  sql -f tests/database.sql
  echo "$db passed"
done
