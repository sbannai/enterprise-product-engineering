#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd -- "$SCRIPT_DIR/.." && pwd)"
cd "$PROJECT_DIR"

CONTAINER_TAG="$(date -u +%Y%m%d%H%M%S)-$$"
CONTAINER="eper-workflow-outbox-disposable-${CONTAINER_TAG}"
DB_NAME="eper_workflow_outbox_test"
PORT=55439
ENV_FILE="/tmp/${CONTAINER}.env"

WORKER_A="eper_outbox_worker_a"
WORKER_B="eper_outbox_worker_b"
WORKFLOW_ADMIN="eper_outbox_admin"

echo "=== EPER Workflow Outbox Disposable DB Setup ==="

for command in docker node python3 openssl; do
  command -v "$command" >/dev/null 2>&1 || {
    echo "ERROR: Required command missing: $command"
    exit 1
  }
done

docker info >/dev/null

docker image inspect postgres:16 >/dev/null || {
  echo "ERROR: postgres:16 is not available locally. No image will be pulled."
  exit 1
}

if docker container inspect "$CONTAINER" >/dev/null 2>&1; then
  echo "ERROR: Container name already exists."
  exit 1
fi

if [[ -e "$ENV_FILE" ]]; then
  echo "ERROR: Environment file already exists: $ENV_FILE"
  exit 1
fi

if [[ ! -f scripts/migrate-workflows.mjs ]]; then
  echo "ERROR: Workflow migration runner not found."
  exit 1
fi

python3 - "$PORT" <<'PY'
import socket
import sys

port = int(sys.argv[1])
sock = socket.socket()
try:
    sock.bind(("127.0.0.1", port))
except OSError:
    raise SystemExit(f"ERROR: Port {port} is already occupied.")
finally:
    sock.close()
PY

ADMIN_PASSWORD="$(openssl rand -hex 24)"
WORKER_A_PASSWORD="$(openssl rand -hex 24)"
WORKER_B_PASSWORD="$(openssl rand -hex 24)"
WORKFLOW_ADMIN_PASSWORD="$(openssl rand -hex 24)"

ADMIN_URL="postgresql://postgres:${ADMIN_PASSWORD}@127.0.0.1:${PORT}/${DB_NAME}"
WORKER_A_URL="postgresql://${WORKER_A}:${WORKER_A_PASSWORD}@127.0.0.1:${PORT}/${DB_NAME}"
WORKER_B_URL="postgresql://${WORKER_B}:${WORKER_B_PASSWORD}@127.0.0.1:${PORT}/${DB_NAME}"
WORKFLOW_ADMIN_URL="postgresql://${WORKFLOW_ADMIN}:${WORKFLOW_ADMIN_PASSWORD}@127.0.0.1:${PORT}/${DB_NAME}"

echo
echo "--- Starting isolated PostgreSQL container ---"

docker run -d \
  --name "$CONTAINER" \
  --label com.eper.workflow-outbox-test=disposable \
  --shm-size=256m \
  --tmpfs /var/lib/postgresql/data:rw,nosuid,nodev,noexec,size=1g \
  --publish "127.0.0.1:${PORT}:5432" \
  --env POSTGRES_PASSWORD="$ADMIN_PASSWORD" \
  --env POSTGRES_DB="$DB_NAME" \
  postgres:16 >/dev/null

python3 - "$CONTAINER" <<'PY'
import json
import subprocess
import sys

data = json.loads(subprocess.check_output(
    ["docker", "inspect", sys.argv[1]], text=True
))[0]

tmpfs = data.get("HostConfig", {}).get("Tmpfs") or {}
mounts = data.get("Mounts") or []

if "/var/lib/postgresql/data" not in tmpfs:
    raise SystemExit("ERROR: PostgreSQL data directory is not tmpfs.")

if mounts:
    raise SystemExit("ERROR: Unexpected persistent Docker mounts detected.")

print("PASS: PostgreSQL data directory uses tmpfs; no persistent mounts.")
PY

echo
echo "--- Waiting for PostgreSQL ---"

READY=false
for attempt in $(seq 1 45); do
  if docker exec "$CONTAINER" \
    pg_isready -U postgres -d "$DB_NAME" >/dev/null 2>&1; then
    READY=true
    break
  fi
  sleep 1
done

if [[ "$READY" != true ]]; then
  echo "ERROR: PostgreSQL did not become ready."
  exit 1
fi

echo "PASS: PostgreSQL is ready."

umask 077
cat > "$ENV_FILE" <<EOF
export WORKFLOW_OUTBOX_TEST_CONTAINER='$CONTAINER'
export WORKFLOW_OUTBOX_TEST_ENV_FILE='$ENV_FILE'
export WORKFLOW_OUTBOX_TEST_PORT='$PORT'
export DATABASE_URL='$ADMIN_URL'
export EPER_WORKFLOW_OUTBOX_TEST_DATABASE_URL='$WORKER_A_URL'
export EPER_WORKFLOW_OUTBOX_TEST_DATABASE_URL_B='$WORKER_B_URL'
export EPER_WORKFLOW_OUTBOX_ADMIN_DATABASE_URL='$WORKFLOW_ADMIN_URL'
EOF

echo
echo "--- Applying isolated database migrations ---"

DATABASE_URL="$ADMIN_URL" \
EPER_WORKFLOW_DATABASE_URL="$ADMIN_URL" \
EPER_AUDIT_DATABASE_URL="$ADMIN_URL" \
node scripts/migrate-workflows.mjs

echo
echo "--- Creating restricted worker logins ---"

docker exec -i "$CONTAINER" \
  psql -U postgres -d "$DB_NAME" -v ON_ERROR_STOP=1 <<SQL

CREATE ROLE ${WORKER_A}
  LOGIN INHERIT NOSUPERUSER NOCREATEDB NOCREATEROLE
  NOREPLICATION NOBYPASSRLS
  PASSWORD '${WORKER_A_PASSWORD}';

CREATE ROLE ${WORKER_B}
  LOGIN INHERIT NOSUPERUSER NOCREATEDB NOCREATEROLE
  NOREPLICATION NOBYPASSRLS
  PASSWORD '${WORKER_B_PASSWORD}';

GRANT eper_workflow_outbox_worker_access TO ${WORKER_A};
GRANT eper_workflow_outbox_worker_access TO ${WORKER_B};

CREATE ROLE ${WORKFLOW_ADMIN}
  LOGIN INHERIT NOSUPERUSER NOCREATEDB NOCREATEROLE
  NOREPLICATION NOBYPASSRLS
  PASSWORD '${WORKFLOW_ADMIN_PASSWORD}';

GRANT eper_workflow_outbox_admin_access TO ${WORKFLOW_ADMIN};
GRANT CONNECT ON DATABASE ${DB_NAME} TO ${WORKFLOW_ADMIN};

SQL

echo
echo "--- Verifying both restricted worker logins ---"

EPER_WORKFLOW_OUTBOX_TEST_DATABASE_URL="$WORKER_A_URL" \
EPER_WORKFLOW_OUTBOX_TEST_DATABASE_URL_B="$WORKER_B_URL" \
node --input-type=module <<'JS'
import pg from "pg";
import {
  assertRestrictedWorkerDatabaseRole,
} from "./dist/packages/workflows/workflow-outbox-worker-database.js";

const workers = [
  ["Worker A", process.env.EPER_WORKFLOW_OUTBOX_TEST_DATABASE_URL, "eper_outbox_worker_a"],
  ["Worker B", process.env.EPER_WORKFLOW_OUTBOX_TEST_DATABASE_URL_B, "eper_outbox_worker_b"],
];

for (const [label, connectionString, expectedRole] of workers) {
  const pool = new pg.Pool({
    connectionString,
    max: 1,
    connectionTimeoutMillis: 5000,
  });

  try {
    await assertRestrictedWorkerDatabaseRole(pool, expectedRole);
    process.stdout.write(`PASS: ${label} restricted-role readiness check.\n`);
  } finally {
    await pool.end();
  }
}
JS

echo
echo "=============================================="
echo "DISPOSABLE DATABASE SETUP COMPLETE"
echo "=============================================="
echo "Container: $CONTAINER"
echo "Database:  $DB_NAME"
echo "Port:      $PORT"
echo "Environment file: $ENV_FILE"
echo
echo "Connection strings and passwords were not printed."
echo
echo "Next test command:"
echo "  set -a"
echo "  source '$ENV_FILE'"
echo "  set +a"
echo "  node --test tests/workflow-outbox-needs-attention-reconciliation.integration.test.mjs"
echo
echo "Cleanup will be performed using the separate cleanup script."
