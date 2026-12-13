#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# AI Speaking Plus — One-command Staging Deploy Script (branch: develop)
# ==============================================================================
# Usage:
#   ./scripts/deploy-develop.sh                  # Full deploy (Web + Backend)
#   ./scripts/deploy-develop.sh --web-only       # Build & sync React web app only
#   ./scripts/deploy-develop.sh --backend-only   # Pull, build & restart Ktor backend only
#   ./scripts/deploy-develop.sh --skip-local-pull # Skip local git pull before web build
# ==============================================================================

SERVER_HOST="${DEPLOY_SERVER_HOST:-ubuntu@193.93.169.198}"
SERVER_REPO="${DEPLOY_SERVER_REPO:-/home/ubuntu/AISpeakingPlus}"
WEB_REMOTE_DIR="${DEPLOY_WEB_REMOTE_DIR:-/var/www/aispeaking.ir/html/app/}"
BRANCH="${DEPLOY_BRANCH:-develop}"
STAGING_URL="${DEPLOY_STAGING_URL:-https://staging.aispeaking.ir/app/}"

DEPLOY_WEB=true
DEPLOY_BACKEND=true
SKIP_LOCAL_PULL=false

for arg in "$@"; do
  case "$arg" in
    --web-only)
      DEPLOY_BACKEND=false
      ;;
    --backend-only)
      DEPLOY_WEB=false
      ;;
    --skip-local-pull)
      SKIP_LOCAL_PULL=true
      ;;
    -h|--help)
      sed -n '3,12p' "$0" | sed 's/^# \{0,1\}//'
      exit 0
      ;;
    *)
      echo "Unknown option: $arg" >&2
      echo "Run '$0 --help' for usage." >&2
      exit 1
      ;;
  esac
done

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"
cd "${REPO_ROOT}"

log() {
  printf '\n\033[1;34m==>\033[0m \033[1m%s\033[0m\n' "$1"
}

warn() {
  printf '\033[1;33m[warn]\033[0m %s\n' "$1"
}

success() {
  printf '\n\033[1;32m✓ %s\033[0m\n' "$1"
}

# Check required local tools
for cmd in git ssh; do
  command -v "$cmd" >/dev/null 2>&1 || { echo "Missing required command: $cmd" >&2; exit 1; }
done

if [ "$DEPLOY_WEB" = true ]; then
  for cmd in pnpm rsync; do
    command -v "$cmd" >/dev/null 2>&1 || { echo "Missing required command: $cmd" >&2; exit 1; }
  done
fi

# ------------------------------------------------------------------------------
# 1. Local git pull & Web build + rsync
# ------------------------------------------------------------------------------
if [ "$DEPLOY_WEB" = true ]; then
  if [ "$SKIP_LOCAL_PULL" = false ]; then
    CURRENT_BRANCH="$(git branch --show-current)"
    if [ "$CURRENT_BRANCH" != "$BRANCH" ]; then
      warn "Local branch is '$CURRENT_BRANCH' (expected '$BRANCH'). Skipping local git pull."
    elif [ -n "$(git status --porcelain)" ]; then
      warn "Local working tree has uncommitted changes. Skipping local git pull (building current local files)."
    else
      log "Pulling latest '$BRANCH' locally..."
      git fetch origin "$BRANCH"
      git pull --ff-only origin "$BRANCH"
    fi
  fi

  log "Building React client app (@aispeaking/client-app)..."
  pnpm --dir web --filter @aispeaking/client-app build

  log "Syncing web dist to ${SERVER_HOST}:${WEB_REMOTE_DIR}..."
  rsync -avz --delete web/apps/client-app/dist/ "${SERVER_HOST}:${WEB_REMOTE_DIR}"
fi

# ------------------------------------------------------------------------------
# 2. Backend pull, FatJar build, Docker build & restart on server
# ------------------------------------------------------------------------------
if [ "$DEPLOY_BACKEND" = true ]; then
  log "Connecting to ${SERVER_HOST} to pull '${BRANCH}' and deploy backend..."
  ssh -o ServerAliveInterval=30 -o ServerAliveCountMax=6 "${SERVER_HOST}" bash -s -- "${SERVER_REPO}" "${BRANCH}" <<'EOF'
set -euo pipefail
SERVER_REPO="$1"
BRANCH="$2"

cd "${SERVER_REPO}"

echo "-> Fetching and pulling origin/${BRANCH}..."
git fetch origin "${BRANCH}"
git checkout "${BRANCH}"
git pull --ff-only origin "${BRANCH}"

echo "-> Building Ktor FatJar..."
./gradlew :server:buildFatJar -x test

echo "-> Building Docker image (ai-speaking:latest)..."
docker build -t ai-speaking:latest -f server/Dockerfile server

echo "-> Updating server-app-1 container..."
(cd server && docker compose up -d --no-deps app)

echo "-> Cleaning up dangling Docker images..."
docker image prune -f >/dev/null 2>&1 || true

echo "-> Waiting for backend healthcheck (http://127.0.0.1:8080/health)..."
for i in $(seq 1 20); do
  if curl -fsS http://127.0.0.1:8080/health >/dev/null 2>&1; then
    echo "-> Backend is healthy!"
    exit 0
  fi
  sleep 2
done

echo "Backend healthcheck did not respond in time!" >&2
docker logs --tail 40 server-app-1 >&2 || true
exit 1
EOF
fi

# ------------------------------------------------------------------------------
# 3. External smoke check
# ------------------------------------------------------------------------------
if command -v curl >/dev/null 2>&1; then
  log "Checking staging URL (${STAGING_URL})..."
  HTTP_CODE="$(curl -s -o /dev/null -w '%{http_code}' --max-time 10 "${STAGING_URL}" || echo "000")"
  echo "Staging HTTP status: ${HTTP_CODE}"
fi

success "Deploy to '${BRANCH}' completed successfully!"
