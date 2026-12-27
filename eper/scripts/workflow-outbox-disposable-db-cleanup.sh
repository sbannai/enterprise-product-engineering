#!/usr/bin/env bash
set -euo pipefail

ENV_FILE="${1:-}"

if [[ -z "$ENV_FILE" || ! -f "$ENV_FILE" ]]; then
  echo "Usage: $0 /tmp/eper-workflow-outbox-disposable-*.env"
  exit 1
fi

set -a
source "$ENV_FILE"
set +a

CONTAINER="${WORKFLOW_OUTBOX_TEST_CONTAINER:-}"

if [[ "$CONTAINER" != eper-workflow-outbox-disposable-* ]]; then
  echo "ERROR: Container name is outside the disposable namespace."
  exit 1
fi

if ! docker container inspect "$CONTAINER" >/dev/null 2>&1; then
  echo "Container already absent."
  rm -f -- "$ENV_FILE"
  exit 0
fi

LABEL="$(docker inspect --format \
  '{{ index .Config.Labels "com.eper.workflow-outbox-test" }}' \
  "$CONTAINER")"

if [[ "$LABEL" != "disposable" ]]; then
  echo "ERROR: Container ownership verification failed."
  echo "No container or volume was removed."
  exit 1
fi

python3 - "$CONTAINER" <<'PY'
import json
import subprocess
import sys

data = json.loads(subprocess.check_output(
    ["docker", "inspect", sys.argv[1]], text=True
))[0]

tmpfs = data.get("HostConfig", {}).get("Tmpfs") or {}
mounts = data.get("Mounts") or []

if "/var/lib/postgresql/data" not in tmpfs or mounts:
    raise SystemExit("ERROR: Disposable storage verification failed.")

print("PASS: Disposable tmpfs storage verified.")
PY

docker rm -f "$CONTAINER"
rm -f -- "$ENV_FILE"

echo "PASS: Disposable container and temporary credentials removed."
echo "No existing EPER volumes were removed."
