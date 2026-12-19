#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."
repo="$PWD"
web="$repo/apps/web"
mkdir -p "$web/visual/snapshots" "$web/dist/storybook-visual"

docker run --rm --init --network none --platform linux/amd64 --shm-size 512m \
  --user "$(id -u):$(id -g)" --env HOME=/tmp --env CI \
  --workdir /repo/apps/web \
  --mount "type=bind,src=$repo/node_modules,dst=/repo/node_modules,readonly" \
  --mount "type=bind,src=$web/node_modules,dst=/repo/apps/web/node_modules,readonly" \
  --mount "type=bind,src=$web/visual,dst=/repo/apps/web/visual,readonly" \
  --mount "type=bind,src=$web/visual/snapshots,dst=/repo/apps/web/visual/snapshots" \
  --mount "type=bind,src=$web/dist/storybook,dst=/repo/apps/web/dist/storybook,readonly" \
  --mount "type=bind,src=$web/dist/storybook-visual,dst=/repo/apps/web/dist/storybook-visual" \
  mcr.microsoft.com/playwright:v1.66.1-noble \
  node node_modules/@playwright/test/cli.js test --config visual/playwright.config.mjs "$@"
