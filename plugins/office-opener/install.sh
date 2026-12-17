#!/bin/bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PLUGIN_NAME="office-opener"
TARGET_DIR="${HOME}/.gemini/config/plugins/${PLUGIN_NAME}"

usage() {
  cat <<'EOF'
Usage: ./install.sh [--workspace <dir>]

Options:
  --workspace <dir>   Install into <dir>/.agents/plugins/office-opener instead of global ~/.gemini/config/plugins/office-opener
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
  echo "[office-opener] Error: Node.js (>= 18) was not found." >&2
  echo "Please install Node.js from https://nodejs.org or via Homebrew (brew install node), then re-run ./install.sh." >&2
  exit 1
fi

NODE_MAJOR="$("${NODE_BIN}" -e 'console.log(process.versions.node.split(".")[0])')"
if [[ "${NODE_MAJOR}" -lt 18 ]]; then
  echo "[office-opener] Error: Node.js >= 18 is required (found v$("${NODE_BIN}" -v))." >&2
  exit 1
fi

if [[ ! -f "${SCRIPT_DIR}/dist/server.cjs" || ! -f "${SCRIPT_DIR}/dist/app.html" ]]; then
  echo "[office-opener] Error: dist/server.cjs or dist/app.html not found in ${SCRIPT_DIR}." >&2
  exit 1
fi

mkdir -p "${TARGET_DIR}/dist" "${TARGET_DIR}/rules" "${TARGET_DIR}/assets" "${TARGET_DIR}/bin"

cp "${SCRIPT_DIR}/plugin.json" "${TARGET_DIR}/plugin.json"
cp "${SCRIPT_DIR}/dist/server.cjs" "${TARGET_DIR}/dist/server.cjs"
cp "${SCRIPT_DIR}/dist/app.html" "${TARGET_DIR}/dist/app.html"
cp "${SCRIPT_DIR}/rules/AGENTS.md" "${TARGET_DIR}/rules/AGENTS.md"
cp "${SCRIPT_DIR}/assets/logo.svg" "${TARGET_DIR}/assets/logo.svg"
cp "${SCRIPT_DIR}/bin/start.sh" "${TARGET_DIR}/bin/start.sh"
chmod 755 "${TARGET_DIR}/bin/start.sh"
[[ -f "${SCRIPT_DIR}/README.md" ]] && cp "${SCRIPT_DIR}/README.md" "${TARGET_DIR}/README.md"
[[ -f "${SCRIPT_DIR}/README.zh-CN.md" ]] && cp "${SCRIPT_DIR}/README.zh-CN.md" "${TARGET_DIR}/README.zh-CN.md"
[[ -f "${SCRIPT_DIR}/LICENSE" ]] && cp "${SCRIPT_DIR}/LICENSE" "${TARGET_DIR}/LICENSE"

# On macOS/Linux GUI apps, PATH may omit /opt/homebrew/bin or nvm.
# Use bin/start.sh wrapper so Antigravity always locates Node reliably.
cat > "${TARGET_DIR}/mcp_config.json" <<'EOF'
{
  "mcpServers": {
    "opener": {
      "command": "/bin/bash",
      "args": [
        "${PLUGIN_ROOT}/bin/start.sh",
        "--data-dir=${PLUGIN_DATA}"
      ]
    }
  }
}
EOF

echo "Installed office-opener to: ${TARGET_DIR}"
echo "Node.js detected: ${NODE_BIN} ($("${NODE_BIN}" -v))"
echo ""
echo "Next steps:"
echo "  1. The plugin is enabled by default and ready for your next Antigravity turn."
echo "  2. If it does not appear immediately in Settings -> Plugins, refresh or restart Antigravity."
