#!/usr/bin/env bash
# Adds sitemap.xml, robots.txt and crawler-ready pages (for Google / WhatsApp / Facebook previews) to the nginx site.
# Safe to run many times. Usage: sudo bash /var/www/giftora/deploy/enable-seo.sh
set -euo pipefail
APP_DIR="${APP_DIR:-/var/www/giftora}"
SITE=/etc/nginx/sites-available/giftora
PORT=$(grep -E '^PORT=' "$APP_DIR/server/.env" | cut -d= -f2)
[ -f "$SITE" ] || { echo "nginx site $SITE not found"; exit 1; }
mkdir -p /etc/nginx/snippets
cp "$SITE" "$SITE.bak-seo"

cat > /etc/nginx/conf.d/giftora-seo-map.conf <<'MAP'
# 1 for search / social crawlers asking for a normal page (not api, uploads, assets, admin or a file with a dot).
map "$uri|$http_user_agent" $giftora_ssr {
    default 0;
    "~*^/(?!api/|uploads/|assets/|admin)[^.|]*\|.*(googlebot|bingbot|duckduckbot|yandexbot|baiduspider|applebot|facebookexternalhit|twitterbot|linkedinbot|whatsapp|telegrambot|slackbot|discordbot|pinterestbot)" 1;
}
MAP

cat > /etc/nginx/snippets/giftora-seo.conf <<SNIP
if (\$giftora_ssr) { rewrite ^ /__giftora_seo last; }
location = /__giftora_seo {
    internal;
    rewrite ^ /api/seo/page break;
    proxy_pass http://127.0.0.1:$PORT;
    proxy_set_header Host \$host;
    proxy_set_header X-Forwarded-Proto \$scheme;
    proxy_set_header X-Seo-Path \$request_uri;
}
location = /sitemap.xml {
    rewrite ^ /api/seo/sitemap.xml break;
    proxy_pass http://127.0.0.1:$PORT;
    proxy_set_header Host \$host;
    proxy_set_header X-Forwarded-Proto \$scheme;
}
location = /robots.txt {
    rewrite ^ /api/seo/robots.txt break;
    proxy_pass http://127.0.0.1:$PORT;
    proxy_set_header Host \$host;
    proxy_set_header X-Forwarded-Proto \$scheme;
}
SNIP

if ! grep -q "giftora-seo.conf" "$SITE"; then
  sed -i -E '/^\s*server_name .*;/a\    include /etc/nginx/snippets/giftora-seo.conf;' "$SITE"
fi
if nginx -t 2>&1 | grep -q "test is successful"; then systemctl reload nginx && echo "SEO routes enabled."
else echo "nginx test failed, restoring old config"; cp "$SITE.bak-seo" "$SITE"; rm -f /etc/nginx/conf.d/giftora-seo-map.conf; nginx -t; exit 1; fi
