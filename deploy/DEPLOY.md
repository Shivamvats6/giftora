# Deploy GIFtora on a Contabo VPS

Domain `giftoracards.com` -> A record to `45.13.59.233` (already added in DNS).
Layout: nginx serves `client/dist`, proxies `/api` and `/uploads` to the Node API (pm2, port 5050). Database stays on MongoDB Atlas.

## First time
1. In MongoDB Atlas -> Network Access, add `45.13.59.233`.
2. SSH in and run:
   ```
   ssh root@45.13.59.233
   mkdir -p /var/www && cd /var/www
   git clone https://github.com/Shivamvats6/giftora.git
   sudo bash giftora/deploy/setup.sh
   ```
   The script asks for your Atlas connection string (hidden) and an admin email, generates the JWT and encryption secrets, builds the site and starts the API.
3. HTTPS: `certbot --nginx -d giftoracards.com`
4. Admin login: `cd /var/www/giftora/server && npm run create-admin -- "Your Name" you@email.com "StrongPassword"` (only if the database has no admin yet), then open `/admin`.

## Updates
```
bash /var/www/giftora/deploy/update.sh
```

## Useful
- Logs: `pm2 logs giftora-api`  - Status: `pm2 status`  - Restart: `pm2 restart giftora-api`
- Health: `curl https://giftoracards.com/api/health`
- Uploaded images live in `/var/www/giftora/server/uploads` (not in git). Back them up.
- `server/.env` is created on the server and never committed.

## SEO (sitemap, robots, crawler pages)
`update.sh` runs `deploy/enable-seo.sh`, which adds `/sitemap.xml`, `/robots.txt` and crawler-ready pages to nginx. Check:
`curl -s https://giftoracards.com/robots.txt`, `curl -s https://giftoracards.com/sitemap.xml | head`,
`curl -s -A "Googlebot" https://giftoracards.com/ | grep -i "<title>\|canonical"`.
