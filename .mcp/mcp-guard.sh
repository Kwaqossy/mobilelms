#!/usr/bin/env bash
set -euo pipefail

allowed_root="/var/www/html/lms"

if [[ -n "${CODEX_PROJECT_ROOT:-}" ]]; then
  candidate_root="$CODEX_PROJECT_ROOT"
else
  candidate_root="$(pwd -P)"
fi

case "$candidate_root" in
  "$allowed_root"|"$allowed_root"/*)
    ;;
  *)
    echo "MCP access denied: this server is restricted to $allowed_root" >&2
    exit 1
    ;;
 esac

exec "$@"
