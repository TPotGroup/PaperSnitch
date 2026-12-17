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
if [[ $# -gt 1 ]]; then
  echo 'Expected at most one probe path' >&2
  exit 2
fi
if [[ $# -eq 1 ]]; then
  if [[ ! -s "$1" || ! -f "$1" || ! -r "$1" ]]; then
    echo 'Expected a readable nonempty probe file' >&2
    exit 2
  fi
  run_check Runtime bun - < "$1"
fi
run_check Format node_modules/.bin/prettier --check packages/contracts
run_check Lint node_modules/.bin/eslint packages/contracts --max-warnings 0
run_check Types node_modules/.bin/tsc -p packages/contracts --noEmit
exit "$failed"
