#!/usr/bin/env bash
# Run on the VPS, from the repo root, to deploy the latest main.
set -euo pipefail

# Must run as the app's own user (postfalcon on postfalcon.co), never root: pm2 is per user, so as
# root `pm2 describe` finds nothing and this would START A SECOND COPY of the app (two schedulers,
# double-published posts), and git/npm would leave root-owned files the app user can't update.
if [ "$(id -u)" -eq 0 ]; then
  echo "Don't run this as root. Run:  su - postfalcon  then  cd $(pwd) && scripts/deploy.sh" >&2
  exit 1
fi

git pull origin main
npm install --omit=dev
npm run migrate

if pm2 describe postfalcon > /dev/null 2>&1; then
  pm2 reload ecosystem.config.cjs --env production
else
  pm2 start ecosystem.config.cjs --env production
fi

pm2 save
