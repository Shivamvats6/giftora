#!/usr/bin/env bash
# Move the live site to a new domain. Usage: sudo bash change-domain.sh giftoracards.com [admin-email]
set -euo pipefail
NEW="${1:?Usage: bash change-domain.sh yourdomain.com [email]}"
EMAIL="${2:-}"
APP=/var/www/giftora
ENVF="$APP/server/.env"
SITE=/etc/nginx/sites-available/giftora
[ -f "$ENVF" ] || { echo "Missing $ENVF"; exit 1; }

echo "1/5 Checking DNS for $NEW ..."
IP=$(curl -s https://api.ipify.org || true)
RES=$(getent hosts "$NEW" | awk '{print $1}' | head -1 || true)
echo "   server IP: $IP   domain resolves to: ${RES:-nothing yet}"
[ "$IP" = "$RES" ] || { echo "DNS does not point here yet. Wait a few minutes and run again."; exit 1; }

echo "2/5 Updating server .env ..."
sed -i "s|^CLIENT_URL=.*|CLIENT_URL=https://$NEW|; s|^PUBLIC_API_URL=.*|PUBLIC_API_URL=https://$NEW|" "$ENVF"

echo "3/5 Updating nginx ..."
sed -i -E "s|server_name .*;|server_name $NEW www.$NEW;|" "$SITE"
nginx -t && systemctl reload nginx

echo "4/5 HTTPS certificate ..."
if [ -n "$EMAIL" ]; then certbot --nginx -d "$NEW" -d "www.$NEW" --non-interactive --agree-tos -m "$EMAIL" --redirect
else certbot --nginx -d "$NEW" -d "www.$NEW" --redirect; fi

echo "5/5 Restarting API ..."
pm2 reload giftora-api --update-env
sleep 3
curl -fsS "https://$NEW/api/health" && echo && echo "Done: https://$NEW"
