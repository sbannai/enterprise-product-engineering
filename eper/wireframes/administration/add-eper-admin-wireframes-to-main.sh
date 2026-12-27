#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_DIR="$(git -C "$SCRIPT_DIR" rev-parse --show-toplevel)"
BRANCH="$(git -C "$REPO_DIR" branch --show-current)"

if [[ -z "$BRANCH" ]]; then
  echo "Detached HEAD. Refusing to stage." >&2
  exit 2
fi

count="$(find "$SCRIPT_DIR" -maxdepth 1 -type f -name '*.html' | wc -l)"
if [[ "$count" -ne 14 ]]; then
  echo "Expected 14 HTML files; found $count." >&2
  exit 2
fi

git -C "$REPO_DIR" add -- eper/wireframes/administration/
git -C "$REPO_DIR" diff --cached --check

echo "Validated $count HTML files."
echo "Branch: $BRANCH"
echo "Staged Administration wireframes and helper script."
echo "Review with: git diff --cached --stat"
echo "No commit or push was performed."
