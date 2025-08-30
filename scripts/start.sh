#!/usr/bin/env bash
set -euo pipefail

# Resolve project root (one level up from this script)
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

echo "[start] working directory: $ROOT_DIR"

if ! command -v node >/dev/null 2>&1; then
  echo "Error: Node.js is not installed or not in PATH" >&2
  exit 1
fi

# Check Node.js major version >= 18
NODE_MAJOR="$(node -p "process.versions.node.split('.') [0]")"
if [[ "${NODE_MAJOR}" -lt 18 ]]; then
  echo "Error: Node.js v18+ is required (current: $(node -v))" >&2
  exit 1
fi

mkdir -p logs run

# Avoid duplicate start if already running
if [[ -f run/app.pid ]]; then
  PID=$(cat run/app.pid)
  if ps -p "$PID" >/dev/null 2>&1; then
    echo "App already running (PID: $PID)"
    exit 0
  else
    echo "Removing stale PID file (PID: $PID)"
    rm -f run/app.pid
  fi
fi

if [[ ! -d node_modules ]]; then
  echo "[start] installing dependencies (npm ci)"
  npm ci
fi

echo "[start] building (npm run build)"
npm run build

echo "[start] launching app in background"
nohup env NODE_ENV="${NODE_ENV:-production}" node dist/index.js \
  >> logs/app.out.log 2>> logs/app.err.log &
echo $! > run/app.pid
echo "Started. PID $(cat run/app.pid). Logs: logs/app.out.log, logs/app.err.log"

