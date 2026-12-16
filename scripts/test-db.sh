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
  export DATABASE_URL="postgresql://ps_test@localhost:5432/$db?host=$dir"
  if [[ "$db" == upgrade ]]; then
    mkdir -p "$dir/first/meta"
    cp packages/db/drizzle/0000_library.sql "$dir/first/"
    node --input-type=module -e 'import fs from "node:fs";const j=JSON.parse(fs.readFileSync("packages/db/drizzle/meta/_journal.json"));j.entries.length=1;console.log(JSON.stringify(j))' > "$dir/first/meta/_journal.json"
    (cd packages/db && node --input-type=module -e '
      import pg from "pg"
      import {drizzle} from "drizzle-orm/node-postgres"
      import {migrate} from "drizzle-orm/node-postgres/migrator"
      const c=new pg.Client({connectionString:process.env.DATABASE_URL})
      await c.connect()
      await migrate(drizzle(c),{migrationsFolder:process.argv[1]})
      await c.end()' "$dir/first")
    sql -f packages/db/seed.sql
    sql -c "INSERT INTO categories VALUES ('local','Local','x','#ffffff')"
  fi
  node packages/db/migrate.mjs
  node packages/db/migrate.mjs
  sql -f packages/db/seed.sql
  sql -f packages/db/seed.sql
  if [[ "$db" == upgrade ]]; then
    [[ $(sql -Atc "DELETE FROM categories WHERE id='local' RETURNING id") == local ]]
  fi
  sql -f tests/database.sql
  echo "$db passed"
done
createdb legacy
export PGDATABASE=legacy
export DATABASE_URL="postgresql://ps_test@localhost:5432/legacy?host=$dir"
sql -f packages/db/legacy/migrate.sql
if node packages/db/migrate.mjs >"$dir/legacy.log" 2>&1; then
  echo 'Unexpectedly accepted a legacy database' >&2
  exit 1
fi
grep -q 'Legacy SQL history detected' "$dir/legacy.log"
[[ $(sql -Atc "select count(*) from schema_migrations") == 2 ]]
echo "legacy guard passed"
