#!/bin/bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PLUGIN_NAME="usage-monitor"
TARGET_DIR="${HOME}/.gemini/config/plugins/${PLUGIN_NAME}"

usage() {
  cat <<'EOF'
Usage: ./install.sh [--workspace <dir>]

Options:
  --workspace <dir>   Install into <dir>/.agents/plugins/usage-monitor instead of global ~/.gemini/config/plugins/usage-monitor
  -h, --help          Show this help message
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --workspace)
      if [[ $# -lt 2 ]]; then
        echo "Error: --workspace requires a directory path" >&2
        exit 1
      fi
      TARGET_DIR="$(cd "$2" && pwd)/.agents/plugins/${PLUGIN_NAME}"
      shift 2
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      echo "Unknown argument: $1" >&2
      usage
      exit 1
      ;;
  esac
done

find_node() {
  local candidates=(
    "/opt/homebrew/bin/node"
    "/usr/local/bin/node"
    "/usr/bin/node"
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
  echo "[usage-monitor] Error: Node.js (>= 18) was not found." >&2
  exit 1
fi

if [[ ! -f "${SCRIPT_DIR}/dist/server.cjs" ]]; then
  echo "[usage-monitor] Error: dist/server.cjs not found in ${SCRIPT_DIR}." >&2
  exit 1
fi

mkdir -p "${TARGET_DIR}/dist" "${TARGET_DIR}/assets" "${TARGET_DIR}/bin"

cp "${SCRIPT_DIR}/plugin.json" "${TARGET_DIR}/plugin.json"
cp "${SCRIPT_DIR}/dist/server.cjs" "${TARGET_DIR}/dist/server.cjs"
if [[ -f "${SCRIPT_DIR}/dist/usage-hud" ]]; then
  rm -f "${TARGET_DIR}/dist/usage-hud"
  cp "${SCRIPT_DIR}/dist/usage-hud" "${TARGET_DIR}/dist/usage-hud"
  chmod 755 "${TARGET_DIR}/dist/usage-hud"
fi
cp "${SCRIPT_DIR}/assets/logo.svg" "${TARGET_DIR}/assets/logo.svg"
cp "${SCRIPT_DIR}/bin/start.sh" "${TARGET_DIR}/bin/start.sh"
chmod 755 "${TARGET_DIR}/bin/start.sh"
[[ -f "${SCRIPT_DIR}/README.md" ]] && cp "${SCRIPT_DIR}/README.md" "${TARGET_DIR}/README.md"
[[ -f "${SCRIPT_DIR}/README.zh-CN.md" ]] && cp "${SCRIPT_DIR}/README.zh-CN.md" "${TARGET_DIR}/README.zh-CN.md"
[[ -f "${SCRIPT_DIR}/LICENSE" ]] && cp "${SCRIPT_DIR}/LICENSE" "${TARGET_DIR}/LICENSE"

cat > "${TARGET_DIR}/mcp_config.json" <<'EOF'
{
  "mcpServers": {
    "monitor": {
      "command": "/bin/bash",
      "args": [
        "${PLUGIN_ROOT}/bin/start.sh",
        "--data-dir=${PLUGIN_DATA}"
      ]
    }
  }
}
EOF

echo "Installed usage-monitor to: ${TARGET_DIR}"
echo "Node.js detected: ${NODE_BIN} ($("${NODE_BIN}" -v))"
