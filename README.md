# GIFtora — Premium Digital Gifting Platform

Gifts. Vouchers. Possibilities. A mobile-first gift card store (React + Vite) with an Express + MongoDB API and a full admin dashboard. Payments, email, WhatsApp and OTP are all configured from the dashboard, not from code.

## Theme

| Role | Colour |
|---|---|
| Midnight Navy (dashboard sidebar, dark surfaces) | `#171329` |
| Premium Violet (primary) | `#7045E8` |
| Electric Lavender (gradients, highlights) | `#A78BFA` |
| Warm Orange (accent, calls to action) | `#FF873B` |
| Off-white (page background) | `#FAF9FD` |
| Text / muted text | `#211D32` / `#858197` |

Fonts (bundled, no Google requests): **Manrope** for headings, **Plus Jakarta Sans** for UI, **Inter** for text and numbers. Icons are Lucide. Colours and fonts can be changed in Admin → Logo, colours & fonts.

## What is inside

- **Store (24 pages):** Home, Shop, Gift Cards, Prepaid Cards, Travel & Experiences, Employee Benefits, Corporate Gifting, Product, Categories, Brands, Search, Cart, Wishlist, Checkout, Order confirmation, Account, Orders, Order details, Contact, About, FAQs, Privacy, Terms, Refund. Fixed bottom navigation on phones (Home, Explore, Categories, My Orders, Account).
- **Admin (26 modules):** Dashboard, Products (variants, images, SEO), Categories, Brands, Banners, Homepage sections, Coupons, Orders, Customers, Enquiries (+ newsletter), Payments, Payment gateway, Email (SMTP + editable templates), WhatsApp, OTP, Notifications, Website settings, Logo/colours/fonts, SEO, Contact, Social links, Profile, Roles & staff, Activity logs, Reports.
- **Payments:** Razorpay with separate test/live keys. Online payments can be switched off from the dashboard; checkout then shows a "Send Enquiry" form that is saved and managed under Enquiries (New, Contacted, In discussion, Converted, Closed, notes, reply by email or WhatsApp).
- **Registration:** name, email, phone, password, then email OTP, then phone OTP. Every OTP rule is in Admin → OTP verification.

## Quick start

Requirements: Node 20+ and a MongoDB Atlas (or any MongoDB) database.

```bash
npm run install:all                # installs server + client (and root dev tools)
cp server/.env.example server/.env # then edit it (see below)
cp client/.env.example client/.env # optional in development
npm run seed                       # demo data + first admin (prints the password once if ADMIN_PASSWORD is empty)
npm run dev                        # API on :5000, store on http://localhost:5173
```

Admin sign-in: `http://localhost:5173/admin/login` with `ADMIN_EMAIL` and the password printed by the seed. To create or reset an admin later: `npm run create-admin --prefix server`.

### MongoDB Atlas
1. Create a free cluster, then Database Access → add a user with a strong password.
2. Network Access → add your server's IP (use 0.0.0.0/0 only for testing).
3. Connect → Drivers → copy the string into `MONGODB_URI` and add the database name (`/giftora`). URL-encode special characters in the password.

### Environment
`server/.env.example` documents every variable. Required: `MONGODB_URI`, `JWT_SECRET`, `SETTINGS_ENCRYPTION_KEY`. In production also set `CLIENT_URL`, `PUBLIC_API_URL`, `NODE_ENV=production`, `TRUST_PROXY`. Never commit `.env`.

## Configure integrations (Admin dashboard)

**Razorpay** — Settings → Payment gateway. Paste Key ID and Key Secret for test mode (Razorpay Dashboard → Account & Settings → API keys), press *Test connection*, switch on *Accept online payments*, save. Add the shown webhook URL in Razorpay → Webhooks with events `payment.captured`, `payment.failed`, `order.paid` and the same webhook secret. Go live by entering live keys and choosing *Live mode*. The secret is stored encrypted and is never returned to the browser. Orders are marked paid only after the server verifies Razorpay's signature.

**Email (SMTP)** — Settings → Email. Enter host, port, encryption, username, password and sender, enable, save, then *Send test email*. Gmail needs an app password; SES, Zoho, Brevo and SendGrid SMTP also work. Subjects and bodies of all templates are editable under *Templates*.

**WhatsApp Cloud API** — Settings → WhatsApp. In Meta for Developers create a WhatsApp app, then enter the permanent access token, Phone number ID, Business account ID and App secret. Set the webhook callback URL and verify token shown on the page in Meta. Meta only allows business-initiated messages with **approved templates**: create them in WhatsApp Manager and enter their exact names and language codes per event. Until a template is approved and entered, that message is not sent.

**OTP providers** — Settings → OTP verification. Email OTP uses your SMTP. Mobile OTP can use WhatsApp (authentication template with a code variable), MSG91 (DLT-approved template, India) or Twilio. The *Console* provider prints codes on the server for local development only and is refused in production. If delivery fails the customer is told so; no code is ever pretended to be sent.

## Security notes
Secrets are AES-256-GCM encrypted in MongoDB and masked in API responses. OTPs and passwords are hashed; OTPs are single-use with expiry, attempt and resend limits. Roles are always read from the database. The API uses Helmet, a CORS allowlist, rate limits, NoSQL operator sanitising, validated image uploads and an audit log.

## Deploy
1. API: any Node host (Render, Railway, VPS). Build command `npm install`, start `npm start --prefix server`. Set the environment variables above and a persistent disk for `UPLOAD_DIR`.
2. Store: `npm run build --prefix client` and host `client/dist` on any static host (Netlify, Vercel, Nginx). Set `VITE_API_URL=https://api.yourdomain.com/api` before building and add the SPA fallback (all routes to `index.html`).
3. Add the store origin to `CLIENT_URL`, set the Razorpay and WhatsApp webhook URLs to `https://api.yourdomain.com/api/...`, and use HTTPS everywhere.

## Checks
`npm run check --prefix server` runs offline tests (encryption, OTP hashing, signatures, validation, sanitising, security headers).
