#!/usr/bin/env bash
# Update the site on the server: pull the latest code, rebuild, restart.
# Run from the repo folder on the server (GitHub Actions does this on every push to main).
set -euo pipefail
cd "$(dirname "$0")/.."
test -f .env.production || { echo "Missing .env.production next to docker-compose.yml"; exit 1; }
git fetch --quiet origin main
git reset --hard --quiet origin/main
docker compose build --pull
docker compose up -d
docker image prune -f >/dev/null
echo "Deployed $(git rev-parse --short HEAD)"
