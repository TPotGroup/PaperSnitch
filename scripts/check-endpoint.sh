set -eu
route=${1:?Use domain/operation}
name=${route#*/}
contract="packages/contracts/src/endpoints/$route.ts"
api="apps/api/src/endpoints/$route.ts"
test="tests/integration/$name.test.mjs"
node_modules/.bin/prettier --write "$contract" "$api" "$test"
(cd packages/db && node --import tsx --test "../../$test")
node_modules/.bin/eslint "$contract" "$api" "$test" --max-warnings 0
node_modules/.bin/tsc --noEmit
node_modules/.bin/tsc -p apps/api --noEmit
node_modules/.bin/tsc -p packages/db --noEmit
node scripts/boundaries.mjs
if [ -f "tests/database/$name.test.mjs" ]; then
  bash scripts/test-db.sh
fi
