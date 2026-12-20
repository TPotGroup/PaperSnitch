#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."
revision=${1:?Expected the verified commit SHA}
: "${RAILWAY_TOKEN:?Missing the production project token}"
: "${RAILWAY_RELEASE_TARGET:?Missing the production service and volume IDs}"
[[ "$revision" =~ ^[0-9a-f]{40}$ && "$(git rev-parse HEAD)" == "$revision" ]]
target() {
  jq -er --arg key "$1" '.[$key] | select(type == "string") |
    select(test("^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$"))' <<<"$RAILWAY_RELEASE_TARGET"
}

project=$(target project)
environment=$(target environment)
volume=$(target volume)
scope=(--project "$project" --environment "$environment")
backup_name="papersnitch-${revision:0:12}-${GITHUB_RUN_ID:?}-${GITHUB_RUN_ATTEMPT:?}"
uploads=$(mktemp -d)
trap 'rm -rf "$uploads"' EXIT

wait_for_backup() {
  local backup
  for ((attempt=0; attempt<40; attempt++)); do
    backup=$(railway api 'query Backup($id:String!) {volumeInstanceBackupList(volumeInstanceId:$id){id name}}' --raw-var "id=$volume" --compact)
    if jq -er --arg name "$backup_name" '.data.volumeInstanceBackupList[] | select(.name == $name) | .id' <<<"$backup"; then
      return
    fi
    sleep 5
  done
  echo "The production backup did not reach the backup list." >&2
  return 1
}

wait_for_deployment() {
  local service=$1 deployment=$2 status
  for ((attempt=0; attempt<90; attempt++)); do
    status=$(railway service status "${scope[@]}" --service "$service" --json |
      jq -r --arg id "$deployment" 'select(.deploymentId == $id) | .status')
    case "$status" in
      SUCCESS) return ;;
      FAILED|CRASHED|REMOVED|CANCELED|SKIPPED)
        echo "$service deployment $deployment ended as $status." >&2
        return 1
        ;;
    esac
    sleep 5
  done
  echo "$service deployment $deployment did not reach SUCCESS." >&2
  return 1
}

deploy() {
  local role=$1 service deployment folder
  service=$(target "$role")
  folder="$uploads/$role"
  mkdir "$folder"
  git archive "$revision" | tar -x -C "$folder"
  local mount='--mount=type=cache,target=/store'
  [[ "$(grep -Fc -- "$mount" "$folder/Dockerfile")" == 4 ]]
  sed "s|$mount|--mount=type=cache,id=s/$service-/store,target=/store|g" \
    "$folder/Dockerfile" > "$folder/Dockerfile.railway"
  mv "$folder/Dockerfile.railway" "$folder/Dockerfile"
  deployment=$(cd "$folder" && railway up "${scope[@]}" --service "$service" --detach --json \
    --message "Verified PaperSnitch ${revision:0:12} $role" | jq -er '.deploymentId')
  echo "$role deployment $deployment"
  wait_for_deployment "$service" "$deployment"
  if [[ "$role" == migration ]]; then
    for ((attempt=0; attempt<12; attempt++)); do
      if railway logs "${scope[@]}" --service "$service" --deployment --lines 50 "$deployment" --json |
        jq -es 'any(.[]; .message == "PAPER_SNITCH_MIGRATION_OK")' > /dev/null; then
        return
      fi
      sleep 5
    done
    echo "The migration completion marker is missing." >&2
    return 1
  fi
}

railway api 'query Scope {projectToken{projectId environmentId}}' --compact |
  jq -e --arg project "$project" --arg environment "$environment" '
    .data.projectToken | .projectId == $project and .environmentId == $environment' > /dev/null
railway api 'mutation Backup($id:String!,$name:String!) {volumeInstanceBackupCreate(volumeInstanceId:$id,name:$name){workflowId}}' \
  --raw-var "id=$volume" --raw-var "name=$backup_name" --compact |
  jq -er '.data.volumeInstanceBackupCreate.workflowId'
wait_for_backup
for role in migration api web worker; do deploy "$role"; done
