#!/bin/sh
# Run inside dev containers: npm ci when package-lock changed or deps missing.
set -e
cd /app
STAMP=node_modules/.docker-ci-stamp
if [ ! -f "$STAMP" ] ||
  [ package-lock.json -nt "$STAMP" ] ||
  ! npm ls --depth=0 >/dev/null 2>&1; then
  echo "[docker-dev] npm ci (lockfile/stamp or broken node_modules)"
  # Hide npm WARN deprecated (transitive: glob, inflight from jest/nest-cli, etc.); errors still print.
  npm ci --no-audit --no-fund --loglevel=error
  touch "$STAMP"
fi
