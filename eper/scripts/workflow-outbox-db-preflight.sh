#!/usr/bin/env bash
set -euo pipefail

echo "=== Workflow Outbox Database Preflight ==="

if ! command -v docker >/dev/null 2>&1; then
  echo "BLOCKED: Docker CLI is not installed or not in PATH."
  exit 1
fi

if ! docker info >/dev/null 2>&1; then
  echo "BLOCKED: Docker daemon is unavailable."
  echo "No resources were changed."
  exit 1
fi

echo
echo "--- Docker daemon ---"
docker info --format 'Docker server: {{.ServerVersion}}'

echo
echo "--- Existing containers ---"
docker ps -a --format 'table {{.Names}}\t{{.Image}}\t{{.Status}}\t{{.Ports}}'

echo
echo "--- Existing volumes ---"
docker volume ls --format 'table {{.Name}}\t{{.Driver}}'

echo
echo "--- Protected EPER volumes ---"
for volume in \
  eper-postgres-data \
  eper_eper-postgres-data \
  eper-postgres-cert-test-data
do
  if docker volume inspect "$volume" >/dev/null 2>&1; then
    echo "PRESERVE: $volume"
  else
    echo "Not present: $volume"
  fi
done

echo
echo "--- PostgreSQL 16 image ---"
if docker image inspect postgres:16 >/dev/null 2>&1; then
  echo "Available locally: postgres:16"
else
  echo "Not available locally: postgres:16"
fi

echo
echo "Preflight complete. No containers, volumes, networks, or databases were changed."
