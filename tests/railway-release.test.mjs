import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { env } from 'node:process'
import test from 'node:test'

const revision = execFileSync('git', ['rev-parse', 'HEAD'], {
  encoding: 'utf8',
}).trim()
const target = Object.fromEntries(
  ['project', 'environment', 'volume', 'migration', 'api', 'web', 'worker'].map(
    (role, index) => [role, '12345678-1234-1234-1234-123456789ab' + index],
  ),
)
function release(t, failAt) {
  const dir = mkdtempSync(join(tmpdir(), 'papersnitch-railway-test-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const log = join(dir, 'railway.log')
  writeFileSync(log, '')
  writeFileSync(
    join(dir, 'railway'),
    `#!/usr/bin/env bash
set -euo pipefail
case "$1:$2" in
  "api:query Scope "*)
    jq -nc --argjson x "$RAILWAY_RELEASE_TARGET" --arg failure "$TEST_FAILURE" '
      {data:{projectToken:{projectId:$x.project,environmentId:
        (if $failure == "scope" then $x.project else $x.environment end)}}}'
    ;;
  "api:mutation Backup("*)
    echo backup >> "$TEST_LOG"
    [[ "$TEST_FAILURE" != backup ]] || exit 1
    echo '{"data":{"volumeInstanceBackupCreate":{"workflowId":"backup-workflow"}}}'
    ;;
  "api:query Backup("*)
    jq -nc --arg name "papersnitch-${'$'}{TEST_REVISION:0:12}-1-1" '{data:{volumeInstanceBackupList:[{id:"backup",name:$name}]}}'
    ;;
  up:*)
    while [[ "$1" != --service ]]; do shift; done
    [[ "$(grep -Fc -- "id=s/$2-/store,target=/store" Dockerfile)" == 4 ]]
    role=$(jq -r --arg id "$2" 'to_entries[] | select(.value == $id) | .key' <<<"$RAILWAY_RELEASE_TARGET")
    echo "$role" >> "$TEST_LOG"
    jq -nc --arg id "$2" '{deploymentId:$id}'
    ;;
  service:status)
    while [[ "$1" != --service ]]; do shift; done
    status=SUCCESS
    if [[ "$TEST_FAILURE" == migration && "$2" == "$(jq -r .migration <<<"$RAILWAY_RELEASE_TARGET")" ]]; then status=FAILED; fi
    jq -nc --arg id "$2" --arg status "$status" '{deploymentId:$id,status:$status}'
    ;;
  logs:*) echo '{"message":"PAPER_SNITCH_MIGRATION_OK"}' ;;
  *) exit 1 ;;
esac
`,
    { mode: 0o700 },
  )
  const result = spawnSync('bash', ['scripts/railway-release.sh', revision], {
    env: {
      ...env,
      PATH: dir + ':' + env.PATH,
      TEST_LOG: log,
      TEST_FAILURE: failAt ?? '',
      TEST_REVISION: revision,
      GITHUB_RUN_ID: '1',
      GITHUB_RUN_ATTEMPT: '1',
      RAILWAY_TOKEN: 'test-fixture',
      RAILWAY_RELEASE_TARGET: JSON.stringify(target),
    },
    encoding: 'utf8',
  })
  return {
    ...result,
    calls: readFileSync(log, 'utf8').trim().split('\n').filter(Boolean),
  }
}

test('Railway release backs up and migrates before rolling out application services', (t) => {
  const result = release(t)
  assert.equal(result.status, 0, result.stderr)
  assert.deepEqual(result.calls, [
    'backup',
    'migration',
    'api',
    'web',
    'worker',
  ])
})

test('Railway release stops after a failed backup', (t) => {
  const result = release(t, 'backup')
  assert.ok(result.status)
  assert.deepEqual(result.calls, ['backup'])
})

test('Railway release rejects credentials for a different environment before writing', (t) => {
  const result = release(t, 'scope')
  assert.ok(result.status)
  assert.deepEqual(result.calls, [])
})

test('Railway release keeps application deploys blocked after a migration failure', (t) => {
  const result = release(t, 'migration')
  assert.equal(result.status, 1)
  assert.deepEqual(result.calls, ['backup', 'migration'])
})
