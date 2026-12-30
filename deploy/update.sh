#!/usr/bin/env bash
# Pull the latest code from GitHub and redeploy.  Usage: bash /var/www/giftora/deploy/update.sh
set -euo pipefail
APP_DIR="${APP_DIR:-/var/www/giftora}"
cd "$APP_DIR"
git pull --ff-only
npm install --omit=dev --prefix server
npm install --prefix client
npm run build --prefix client
chmod -R o+rX client/dist
pm2 reload giftora-api --update-env
bash "$APP_DIR/deploy/enable-seo.sh" || echo "(SEO nginx step skipped: run it as root with sudo)"
echo "Updated."
