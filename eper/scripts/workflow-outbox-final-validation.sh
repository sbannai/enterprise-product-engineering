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

: "${DATABASE_URL:?Missing disposable fixture DATABASE_URL}"
: "${EPER_WORKFLOW_OUTBOX_TEST_DATABASE_URL:?Missing worker A URL}"
: "${EPER_WORKFLOW_OUTBOX_TEST_DATABASE_URL_B:?Missing worker B URL}"
: "${EPER_WORKFLOW_OUTBOX_ADMIN_DATABASE_URL:?Missing restricted admin URL}"

if [[ "$EPER_WORKFLOW_OUTBOX_ADMIN_DATABASE_URL" == "$DATABASE_URL" ]]; then
  echo "ERROR: Workflow admin login must be separate from the fixture login."
  exit 1
fi

CONTAINER="${WORKFLOW_OUTBOX_TEST_CONTAINER:-}"

if [[ "$CONTAINER" != eper-workflow-outbox-disposable-* ]]; then
  echo "ERROR: Invalid disposable container identity."
  exit 1
fi

docker inspect "$CONTAINER" | python3 -c '
import json, sys
c = json.load(sys.stdin)[0]
assert c["State"]["Running"]
assert c["Config"]["Labels"].get("com.eper.workflow-outbox-test") == "disposable"
assert "/var/lib/postgresql/data" in (c["HostConfig"].get("Tmpfs") or {})
assert not c.get("Mounts")
print("PASS: Disposable PostgreSQL isolation verified.")
'

set -a
source "$ENV_FILE"
set +a

export EPER_WORKFLOW_OUTBOX_EXPECTED_DATABASE_ROLE="eper_outbox_worker_a"
export EPER_WORKFLOW_OUTBOX_EXPECTED_DATABASE_ROLE_B="eper_outbox_worker_b"

echo
echo "=== TypeScript build ==="
npm run build

echo
echo "=== Complete workflow outbox test suite (zero skips required) ==="
if ! TEST_OUTPUT="$(node --test --test-concurrency=1 tests/workflow-outbox-*.test.mjs 2>&1)"; then
  printf '%s\n' "$TEST_OUTPUT"
  exit 1
fi
printf '%s\n' "$TEST_OUTPUT"

if grep -Eq 'ℹ skipped [1-9][0-9]*|# skipped [1-9][0-9]*|# SKIP' <<<"$TEST_OUTPUT"; then
  echo "ERROR: Integration suite contains skipped tests."
  exit 1
fi

if ! grep -Eq 'ℹ skipped 0|# skipped 0' <<<"$TEST_OUTPUT"; then
  echo "ERROR: Could not verify the zero-skip test summary."
  exit 1
fi

echo
echo "=== Git whitespace validation ==="
git diff --check

echo
echo "PASS: Final workflow outbox validation completed."
