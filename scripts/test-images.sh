#!/usr/bin/env bash
set -euo pipefail
api=${1:?API image}
worker=${2:?Worker image}
web=${3:?Web image}
network="papersnitch-test-$(openssl rand -hex 8)"
docker network create --internal "$network" >/dev/null
cleanup() {
  for role in web worker api storage db; do
    docker container rm -fv "$network-$role" >/dev/null 2>&1 || true
  done
  docker network rm "$network" >/dev/null
}
trap cleanup EXIT
service() {
  local role="$1"
  shift
  docker run --detach --network "$network" --name "$network-$role" --network-alias "$role" "$@" >/dev/null
}
export POSTGRES_PASSWORD RUSTFS_ACCESS_KEY RUSTFS_SECRET_KEY
POSTGRES_PASSWORD="$(openssl rand -hex 24)"
RUSTFS_ACCESS_KEY="$(openssl rand -hex 10 | tr '[:lower:]' '[:upper:]')"
RUSTFS_SECRET_KEY="$(openssl rand -hex 32)"
export DATABASE_URL="postgresql://postgres:$POSTGRES_PASSWORD@db/papersnitch_test"
export AWS_ACCESS_KEY_ID="$RUSTFS_ACCESS_KEY" AWS_SECRET_ACCESS_KEY="$RUSTFS_SECRET_KEY"
export AWS_REGION=us-east-1 S3_BUCKET=papersnitch-test AWS_ENDPOINT_URL_S3=http://storage:9000
backend=(-e DATABASE_URL -e AWS_ACCESS_KEY_ID -e AWS_SECRET_ACCESS_KEY -e AWS_REGION -e S3_BUCKET -e AWS_ENDPOINT_URL_S3)
service db -e POSTGRES_DB=papersnitch_test -e POSTGRES_PASSWORD postgres:15-bookworm
service storage -e RUSTFS_ACCESS_KEY -e RUSTFS_SECRET_KEY rustfs/rustfs:1.0.7 /data
for _ in {1..45}; do
  if docker exec "$network-db" pg_isready -h 127.0.0.1 -U postgres -d papersnitch_test >/dev/null; then break; fi
  sleep 1
done
docker exec "$network-db" createdb -U postgres recovered
docker run --rm --network "$network" -e DATABASE_URL "$api" node scripts/migrate.mjs
docker run --rm --network "$network" "${backend[@]}" --volume "$PWD/tests:/app/tests:ro" "$worker" node tests/runtime/recovery.mjs
docker run --rm --network "$network" "${backend[@]}" "$worker" node apps/worker/scripts/originals.mjs check
docker run --rm --network "$network" "${backend[@]}" "$api" node apps/api/scripts/status.mjs --ready
service api -e WEB_ORIGIN=https://papersnitch.test "${backend[@]}" "$api"
service worker "${backend[@]}" "$worker"
service web -e API_ORIGIN=http://api:3000 "$web"
for _ in {1..30}; do
  if [[ $(docker inspect -f '{{.State.Health.Status}}' "$network-worker") == healthy ]] &&
    docker run --rm --network "$network" "$api" node apps/api/scripts/smoke.mjs http://web:3100; then
    if ! docker logs "$network-worker" 2>&1 | grep -q 'Import worker unavailable'; then exit 0; fi
    break
  fi
  sleep 1
done
for role in web worker api; do docker logs "$network-$role"; done
exit 1
