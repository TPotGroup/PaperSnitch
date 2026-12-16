set -u
failed=0
run_check() {
  local name=$1
  shift
  if "$@"; then
    echo "$name passed"
  else
    echo "$name failed" >&2
    failed=1
  fi
}
examples=$(cat)
if [[ -n ${examples//[[:space:]]/} ]]; then
  run_check Runtime bun - <<< "$examples"
else
  echo 'Supply runtime assertions on stdin' >&2
  failed=1
fi
run_check Format node_modules/.bin/prettier --check packages/contracts
run_check Lint node_modules/.bin/eslint packages/contracts --max-warnings 0
run_check Types node_modules/.bin/tsc -p packages/contracts --noEmit
exit "$failed"
