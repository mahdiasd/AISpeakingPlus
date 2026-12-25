#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# AI Speaking Plus — Self-Hosted Capacitor OTA Publish & Rollback CLI
# ==============================================================================
# Usage:
#   Publish a new OTA bundle:
#     ./scripts/deploy-ota.sh --channel cafebazaar --version 2.0.2 --min-native 12 \
#       [--max-native 20] [--mandatory] [--notes "توضیحات نسخه"] [--dry-run]
#
#   Rollback (re-activate an existing release):
#     ./scripts/deploy-ota.sh --rollback <release-id>
#
#   Deactivate an existing release:
#     ./scripts/deploy-ota.sh --deactivate <release-id>
#
# Environment variables:
#   OTA_SERVER_HOST   SSH host for rsync (default: ubuntu@185.239.0.230)
#   OTA_REMOTE_DIR    Remote Nginx OTA root (default: /var/www/aispeaking.ir/html/ota)
#   OTA_PUBLIC_BASE   Public HTTPS base URL (default: https://aispeaking.ir/ota)
#   OTA_API_BASE_URL  Backend API base URL (default: https://aispeaking.ir)
#   ADMIN_JWT         Admin Bearer token (required for publish/rollback/deactivate)
# ==============================================================================

SERVER_HOST="${OTA_SERVER_HOST:-ubuntu@185.239.0.230}"
REMOTE_DIR="${OTA_REMOTE_DIR:-/var/www/aispeaking.ir/html/ota}"
PUBLIC_BASE="${OTA_PUBLIC_BASE:-https://aispeaking.ir/ota}"
API_BASE_URL="${OTA_API_BASE_URL:-https://aispeaking.ir}"
ADMIN_JWT="${ADMIN_JWT:-}"

CHANNEL=""
VERSION=""
MIN_NATIVE=""
MAX_NATIVE=""
MANDATORY=false
NOTES=""
DRY_RUN=false
ROLLBACK_ID=""
DEACTIVATE_ID=""

while [[ $# -gt 0 ]]; do
  case "$1" in
    --channel)
      CHANNEL="${2:-}"
      shift 2
      ;;
    --version)
      VERSION="${2:-}"
      shift 2
      ;;
    --min-native)
      MIN_NATIVE="${2:-}"
      shift 2
      ;;
    --max-native)
      MAX_NATIVE="${2:-}"
      shift 2
      ;;
    --mandatory)
      MANDATORY=true
      shift
      ;;
    --notes)
      NOTES="${2:-}"
      shift 2
      ;;
    --dry-run)
      DRY_RUN=true
      shift
      ;;
    --rollback)
      ROLLBACK_ID="${2:-}"
      shift 2
      ;;
    --deactivate)
      DEACTIVATE_ID="${2:-}"
      shift 2
      ;;
    -h|--help)
      sed -n '3,24p' "$0" | sed 's/^# \{0,1\}//'
      exit 0
      ;;
    *)
      echo "Unknown option: $1" >&2
      echo "Run '$0 --help' for usage." >&2
      exit 1
      ;;
  esac
done

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"
cd "${REPO_ROOT}"

compute_sha256() {
  local file="$1"
  if command -v sha256sum >/dev/null 2>&1; then
    sha256sum "$file" | awk '{print $1}'
  elif command -v shasum >/dev/null 2>&1; then
    shasum -a 256 "$file" | awk '{print $1}'
  else
    echo "Missing sha256sum or shasum command" >&2
    exit 1
  fi
}

require_admin_jwt() {
  if [[ -z "${ADMIN_JWT}" ]]; then
    echo "ADMIN_JWT environment variable is required for API operations." >&2
    exit 1
  fi
}

# ------------------------------------------------------------------------------
# Rollback / Deactivate modes
# ------------------------------------------------------------------------------
if [[ -n "${ROLLBACK_ID}" ]]; then
  require_admin_jwt
  echo "==> Activating OTA release #${ROLLBACK_ID} (rollback)..."
  curl -fsS -X POST "${API_BASE_URL%/}/api/admin/ota/releases/${ROLLBACK_ID}/activate" \
    -H "Authorization: Bearer ${ADMIN_JWT}" \
    -H "Accept: application/json"
  echo
  exit 0
fi

if [[ -n "${DEACTIVATE_ID}" ]]; then
  require_admin_jwt
  echo "==> Deactivating OTA release #${DEACTIVATE_ID}..."
  curl -fsS -X POST "${API_BASE_URL%/}/api/admin/ota/releases/${DEACTIVATE_ID}/deactivate" \
    -H "Authorization: Bearer ${ADMIN_JWT}" \
    -H "Accept: application/json"
  echo
  exit 0
fi

# ------------------------------------------------------------------------------
# Publish mode validation
# ------------------------------------------------------------------------------
if [[ "${CHANNEL}" != "cafebazaar" && "${CHANNEL}" != "myket" ]]; then
  echo "Invalid or missing --channel (expected 'cafebazaar' or 'myket')." >&2
  exit 1
fi

if [[ -z "${VERSION}" ]]; then
  echo "Missing required --version." >&2
  exit 1
fi

if [[ -z "${MIN_NATIVE}" ]] || ! [[ "${MIN_NATIVE}" =~ ^[0-9]+$ ]] || [[ "${MIN_NATIVE}" -lt 1 ]]; then
  echo "Invalid or missing --min-native (expected positive integer versionCode)." >&2
  exit 1
fi

if [[ -n "${MAX_NATIVE}" ]] && { ! [[ "${MAX_NATIVE}" =~ ^[0-9]+$ ]] || [[ "${MAX_NATIVE}" -lt "${MIN_NATIVE}" ]]; }; then
  echo "Invalid --max-native (must be an integer >= --min-native)." >&2
  exit 1
fi

for cmd in pnpm zip unzip curl; do
  command -v "$cmd" >/dev/null 2>&1 || { echo "Missing required command: $cmd" >&2; exit 1; }
done

# ------------------------------------------------------------------------------
# Build isolated channel bundle (no sourcemaps)
# ------------------------------------------------------------------------------
echo "==> Building OTA bundle for channel='${CHANNEL}' version='${VERSION}'..."
VITE_DISTRIBUTION_CHANNEL="${CHANNEL}" \
VITE_API_BASE_URL="${API_BASE_URL%/}" \
VITE_OTA_BUILD="true" \
VITE_OTA_BUNDLE_VERSION="${VERSION}" \
  pnpm --dir web --filter @aispeaking/client-app build

DIST_DIR="${REPO_ROOT}/web/apps/client-app/dist"
if [[ ! -f "${DIST_DIR}/index.html" ]]; then
  echo "Expected ${DIST_DIR}/index.html to exist after build." >&2
  exit 1
fi

OUT_DIR="${REPO_ROOT}/tmp/ota-builds/${CHANNEL}"
mkdir -p "${OUT_DIR}"
ZIP_PATH="${OUT_DIR}/${VERSION}.zip"
rm -f "${ZIP_PATH}"

echo "==> Creating archive ${ZIP_PATH} (index.html at root, excluding *.map)..."
(cd "${DIST_DIR}" && zip -r -q "${ZIP_PATH}" . -x '*.map')

if ! unzip -l "${ZIP_PATH}" | awk '{print $4}' | grep -qx "index.html"; then
  echo "Archive verification failed: index.html is not at the root of ${ZIP_PATH}" >&2
  exit 1
fi

if unzip -l "${ZIP_PATH}" | grep -q '\.map$'; then
  echo "Archive verification failed: sourcemap (*.map) found inside ${ZIP_PATH}" >&2
  exit 1
fi

SHA256="$(compute_sha256 "${ZIP_PATH}")"
SIZE_BYTES="$(wc -c < "${ZIP_PATH}" | tr -d '[:space:]')"
BUNDLE_URL="${PUBLIC_BASE%/}/${CHANNEL}/${VERSION}.zip"

echo "==> Bundle ready:"
echo "    Channel:     ${CHANNEL}"
echo "    Version:     ${VERSION}"
echo "    Min Native:  ${MIN_NATIVE}"
echo "    Max Native:  ${MAX_NATIVE:-none}"
echo "    Mandatory:   ${MANDATORY}"
echo "    Size Bytes:  ${SIZE_BYTES}"
echo "    SHA-256:     ${SHA256}"
echo "    Public URL:  ${BUNDLE_URL}"
echo "    Archive:     ${ZIP_PATH}"

if [[ "${DRY_RUN}" == "true" ]]; then
  echo "==> Dry-run complete (skipped rsync upload and admin API registration)."
  exit 0
fi

require_admin_jwt
command -v ssh >/dev/null 2>&1 || { echo "Missing required command: ssh" >&2; exit 1; }
command -v rsync >/dev/null 2>&1 || { echo "Missing required command: rsync" >&2; exit 1; }

REMOTE_CHANNEL_DIR="${REMOTE_DIR%/}/${CHANNEL}"
echo "==> Uploading bundle to ${SERVER_HOST}:${REMOTE_CHANNEL_DIR}/${VERSION}.zip..."
ssh "${SERVER_HOST}" "mkdir -p '${REMOTE_CHANNEL_DIR}'"
rsync -avz "${ZIP_PATH}" "${SERVER_HOST}:${REMOTE_CHANNEL_DIR}/${VERSION}.zip"

PAYLOAD="$(python3 - <<PYEOF
import json
data = {
    "channel": "${CHANNEL}",
    "version": "${VERSION}",
    "url": "${BUNDLE_URL}",
    "checksum": "${SHA256}",
    "sizeBytes": int("${SIZE_BYTES}"),
    "minNativeVersionCode": int("${MIN_NATIVE}"),
    "mandatory": "${MANDATORY}" == "true",
    "activateImmediately": True,
}
max_native = "${MAX_NATIVE}"
if max_native:
    data["maxNativeVersionCode"] = int(max_native)
notes = """${NOTES}""".strip()
if notes:
    data["releaseNotes"] = notes
print(json.dumps(data, ensure_ascii=False))
PYEOF
)"

echo "==> Registering release via ${API_BASE_URL%/}/api/admin/ota/releases..."
curl -fsS -X POST "${API_BASE_URL%/}/api/admin/ota/releases" \
  -H "Authorization: Bearer ${ADMIN_JWT}" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json" \
  -d "${PAYLOAD}"
echo
echo "✓ OTA release ${CHANNEL}@${VERSION} published successfully!"
