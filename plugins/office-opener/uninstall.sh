#!/bin/bash
set -euo pipefail

PLUGIN_NAME="office-opener"
TARGET_DIR="${HOME}/.gemini/config/plugins/${PLUGIN_NAME}"

if [[ "${1:-}" == "--workspace" ]]; then
  if [[ $# -lt 2 ]]; then
    echo "Error: --workspace requires a directory path" >&2
    exit 1
  fi
  TARGET_DIR="$(cd "$2" && pwd)/.agents/plugins/${PLUGIN_NAME}"
elif [[ "${1:-}" == "-h" || "${1:-}" == "--help" ]]; then
  echo "Usage: ./uninstall.sh [--workspace <dir>]"
  exit 0
fi

if [[ -d "${TARGET_DIR}" ]]; then
  rm -rf "${TARGET_DIR}"
  echo "Removed ${TARGET_DIR}"
else
  echo "Plugin not found at ${TARGET_DIR} (nothing to remove)."
fi
