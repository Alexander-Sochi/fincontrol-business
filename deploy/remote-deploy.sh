#!/usr/bin/env bash
set -euo pipefail

APP_DIR="${APP_DIR:-/var/www/fincontrol-business}"
SERVICE_NAME="${SERVICE_NAME:-fincontrol-business}"
RELEASE_ARCHIVE="${RELEASE_ARCHIVE:-/tmp/fincontrol-business-release.tgz}"

export NVM_DIR="/root/.nvm"
if [ -s "$NVM_DIR/nvm.sh" ]; then
  . "$NVM_DIR/nvm.sh"
fi

export PATH="/root/.nvm/versions/node/v20.20.0/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"

if ! command -v rsync >/dev/null 2>&1; then
  echo "rsync is required on the server." >&2
  exit 1
fi

if ! command -v node >/dev/null 2>&1; then
  echo "node is required on the server." >&2
  exit 1
fi

if ! command -v npm >/dev/null 2>&1; then
  echo "npm is required on the server." >&2
  exit 1
fi

if ! command -v pm2 >/dev/null 2>&1; then
  echo "pm2 is required on the server." >&2
  exit 1
fi

if [ ! -f "$RELEASE_ARCHIVE" ]; then
  echo "Release archive not found: $RELEASE_ARCHIVE" >&2
  exit 1
fi

if [ ! -d "$APP_DIR" ]; then
  echo "Application directory not found: $APP_DIR" >&2
  exit 1
fi

if [ ! -f "$APP_DIR/.env" ]; then
  echo "Missing $APP_DIR/.env. Create it on the server before deploying." >&2
  exit 1
fi

RELEASE_DIR="$(mktemp -d /tmp/fincontrol-business-release.XXXXXX)"

cleanup() {
  rm -rf "$RELEASE_DIR"
  rm -f "$RELEASE_ARCHIVE"
}

trap cleanup EXIT

echo "Extracting release archive..."
tar -xzf "$RELEASE_ARCHIVE" -C "$RELEASE_DIR"

echo "Copying environment file..."
cp "$APP_DIR/.env" "$RELEASE_DIR/.env"

cd "$RELEASE_DIR"
export NEXT_TELEMETRY_DISABLED="${NEXT_TELEMETRY_DISABLED:-1}"

echo "Installing dependencies..."
npm ci --include=dev --no-audit --no-fund

echo "Building application..."
export NODE_ENV=production
export NEXT_BUILD_WORKERS="${NEXT_BUILD_WORKERS:-1}"
npm run build

echo "Pruning dev dependencies..."
npm prune --omit=dev --no-audit --no-fund

echo "Syncing new release to '$APP_DIR'..."
rsync -a \
  --delete \
  --delete-delay \
  --delay-updates \
  --exclude '.git' \
  --exclude '.github' \
  --exclude '.env' \
  --exclude '.env.production' \
  --exclude '.env.local' \
  --exclude '.env*.local' \
  "$RELEASE_DIR"/ "$APP_DIR"/

cd "$APP_DIR"

echo "Restarting PM2 process '$SERVICE_NAME'..."
if pm2 describe "$SERVICE_NAME" >/dev/null 2>&1; then
  pm2 restart "$SERVICE_NAME"
else
  pm2 start npm --name "$SERVICE_NAME" -- start
fi

echo "Saving PM2 process list..."
pm2 save

echo "Deployment completed successfully."
