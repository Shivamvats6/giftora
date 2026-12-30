#!/usr/bin/env bash
# GIFtora first-time setup for Ubuntu/Debian (Contabo VPS). Run as root:  sudo bash deploy/setup.sh
# Safe to re-run. Does not touch other nginx sites or other apps on the server.
set -euo pipefail

DOMAIN="${DOMAIN:-giftoracards.com}"
REPO="${REPO:-https://github.com/Shivamvats6/giftora.git}"
APP_DIR="${APP_DIR:-/var/www/giftora}"
APP_PORT="${APP_PORT:-5050}"          # 5050 on purpose: other apps on this VPS may already use 5000
PM2_NAME="giftora-api"

[ "$(id -u)" -eq 0 ] || { echo "Run as root: sudo bash deploy/setup.sh"; exit 1; }

echo "==> 1/8 System packages"
export DEBIAN_FRONTEND=noninteractive
apt-get update -y --allow-releaseinfo-change || echo "Warning: apt-get update had errors from another repository; continuing."
apt-get install -y git curl nginx certbot python3-certbot-nginx ca-certificates openssl

echo "==> 2/8 Node.js"
need_node=1
if command -v node >/dev/null 2>&1; then
  major="$(node -v | sed 's/^v//; s/\..*//')"
  if [ "$major" -ge 18 ]; then need_node=0; echo "Using existing Node $(node -v)"; else echo "Existing Node $(node -v) is too old for this app."; fi
fi
if [ "$need_node" -eq 1 ]; then
  if command -v pm2 >/dev/null 2>&1; then echo "Other apps (pm2) are running on an old Node. Upgrade Node yourself first (e.g. with nvm), then re-run."; exit 1; fi
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -y nodejs
fi
command -v pm2 >/dev/null 2>&1 || npm install -g pm2

echo "==> 3/8 Get the code into $APP_DIR"
mkdir -p "$(dirname "$APP_DIR")"
if [ -d "$APP_DIR/.git" ]; then git -C "$APP_DIR" pull --ff-only; else git clone "$REPO" "$APP_DIR"; fi
cd "$APP_DIR"

echo "==> 4/8 Server environment file"
if [ ! -f server/.env ]; then
  echo "Paste your MongoDB Atlas connection string (input is hidden). Use the same one as your local server/.env to keep your data."
  read -rsp "MONGODB_URI: " MONGO; echo
  [ -n "$MONGO" ] || { echo "MONGODB_URI is required."; exit 1; }
  read -rp "Admin email (for 'create-admin'): " ADMIN_MAIL
  JWT="$(openssl rand -hex 48)"; ENC="$(openssl rand -hex 48)"
  ( umask 077
  cat > server/.env <<ENV
MONGODB_URI=$MONGO
JWT_SECRET=$JWT
SETTINGS_ENCRYPTION_KEY=$ENC
PORT=$APP_PORT
NODE_ENV=production
CLIENT_URL=https://$DOMAIN
PUBLIC_API_URL=https://$DOMAIN
TRUST_PROXY=1
JWT_EXPIRES_IN=7d
DNS_SERVERS=8.8.8.8,1.1.1.1
ADMIN_EMAIL=$ADMIN_MAIL
ADMIN_PASSWORD=
UPLOAD_DIR=uploads
ENV
  )
  chmod 600 server/.env
  echo "Created server/.env with freshly generated secrets."
  echo "IMPORTANT: if this is a database that already holds saved Razorpay/SMTP keys from your local run, those were encrypted with your OLD SETTINGS_ENCRYPTION_KEY."
  echo "           Put the old key into server/.env (SETTINGS_ENCRYPTION_KEY=...) or re-enter those keys in the dashboard."
else
  echo "server/.env already exists, keeping it."
fi
if ss -ltn "( sport = :$(grep -E '^PORT=' server/.env | cut -d= -f2) )" 2>/dev/null | grep -q LISTEN && ! pm2 describe "$PM2_NAME" >/dev/null 2>&1; then
  echo "Port $(grep -E '^PORT=' server/.env | cut -d= -f2) is already used by another program. Change PORT in server/.env and re-run."; exit 1
fi

echo "==> 5/8 Install dependencies and build the website"
npm install --omit=dev --prefix server
npm install --prefix client
npm run build --prefix client
chmod -R o+rX client/dist   # nginx must be able to read the built site
mkdir -p server/uploads

echo "==> 6/8 Start the API with pm2"
pm2 delete "$PM2_NAME" >/dev/null 2>&1 || true
pm2 start deploy/ecosystem.config.cjs
pm2 save
pm2 startup systemd -u root --hp /root >/dev/null 2>&1 || true

echo "==> 7/8 nginx"
sed "s#__DOMAIN__#$DOMAIN#g; s#__APP_DIR__#$APP_DIR#g; s#__PORT__#$(grep -E '^PORT=' server/.env | cut -d= -f2)#g" deploy/nginx-giftora.conf > /etc/nginx/sites-available/giftora
ln -sf /etc/nginx/sites-available/giftora /etc/nginx/sites-enabled/giftora
bash deploy/enable-seo.sh
nginx -t
systemctl reload nginx

echo "==> 8/8 API health check"
sleep 3
curl -fsS "http://127.0.0.1:$(grep -E '^PORT=' server/.env | cut -d= -f2)/api/health" && echo || { echo "API did not answer. Check: pm2 logs $PM2_NAME"; exit 1; }

cat <<DONE

Done. The site answers on http://$DOMAIN
Next:
  1. HTTPS (needs the DNS A record -> this server, which you already have):
       certbot --nginx -d $DOMAIN
  2. Atlas: add this server's IP (45.13.59.233) in Atlas -> Network Access.
  3. Admin user:  cd $APP_DIR/server && npm run create-admin -- "Your Name" you@email.com "StrongPassword"
  4. Open https://$DOMAIN/admin and set Razorpay, email, WhatsApp and OTP in the dashboard.
DONE
