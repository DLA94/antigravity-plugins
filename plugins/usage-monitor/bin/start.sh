#!/bin/bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SERVER_JS="${SCRIPT_DIR}/../dist/server.cjs"

find_node() {
  local candidates=(
    "/opt/homebrew/bin/node"
    "/usr/local/bin/node"
    "${HOME}/.volta/bin/node"
    "${HOME}/.local/share/mise/shims/node"
  )
  for cand in "${candidates[@]}"; do
    if [[ -x "${cand}" ]]; then
      echo "${cand}"
      return 0
    fi
  done

  if command -v node >/dev/null 2>&1; then
    command -v node
    return 0
  fi

  if [[ -d "${HOME}/.nvm/versions/node" ]]; then
    local latest_nvm
    latest_nvm="$(ls -1d "${HOME}/.nvm/versions/node"/*/bin/node 2>/dev/null | sort -V | tail -n 1 || true)"
    if [[ -n "${latest_nvm}" && -x "${latest_nvm}" ]]; then
      echo "${latest_nvm}"
      return 0
    fi
  fi

  return 1
}

NODE_BIN="$(find_node || true)"
if [[ -z "${NODE_BIN}" ]]; then
  echo "[usage-monitor] Error: node executable not found in /opt/homebrew/bin, /usr/local/bin, PATH, or nvm." >&2
  exit 127
fi

exec "${NODE_BIN}" "${SERVER_JS}" "$@"
