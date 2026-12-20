#!/usr/bin/env bash
set -euo pipefail

case "${1:-}" in
  deploy|rollback) ;;
  *) echo 'Expected deploy or rollback and a verified digest file.' >&2; exit 1 ;;
esac
manifest=${2:?Image digest file required}
for role in api worker web; do
  image=$(grep "^$role=" "$manifest" | cut -d= -f2-)
  if [[ ! $image =~ ^ghcr.io/[a-z0-9._/-]+-$role@sha256:[a-f0-9]{64}$ ]]; then
    echo "Invalid $role digest" >&2
    exit 1
  fi
  case "$role" in
    api) export API_IMAGE="$image" ;;
    worker) export WORKER_IMAGE="$image" ;;
    web) export WEB_IMAGE="$image" ;;
  esac
done
compose=(docker compose --project-name papersnitch --file scripts/release.compose.yml)
"${compose[@]}" pull
if [[ $1 == deploy ]]; then
  "${compose[@]}" run --rm --no-deps api node --input-type=module -e '
    import { validatedWebOrigin } from "./apps/api/src/web-origin.ts"
    import { accountConfig } from "./apps/api/src/accounts/providers.ts"
    validatedWebOrigin(process.env.WEB_ORIGIN, true)
    accountConfig()
  '
  "${compose[@]}" run --rm --no-deps worker node apps/worker/scripts/originals.mjs check
fi
"${compose[@]}" stop worker
if [[ $1 == deploy ]]; then
  docker run --rm --env-file "${MIGRATION_ENV_FILE:?}" "$API_IMAGE" node scripts/migrate.mjs
fi
"${compose[@]}" up -d --wait --no-deps api web
if [[ $1 == deploy ]]; then
  "${compose[@]}" run --rm --no-deps api node apps/api/scripts/status.mjs --ready
fi
"${compose[@]}" run --rm --no-deps api node apps/api/scripts/smoke.mjs http://web:3100
"${compose[@]}" up -d --wait --no-deps worker
