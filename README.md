# Albuquerque Prints

A Next.js storefront for desert-noir and chemistry-lab themed poster prints, with an admin console, order tracking, and Razorpay checkout.

## Architecture (free tier)

| Part | Service | Notes |
|---|---|---|
| App (pages + API routes) | **Cloudflare Workers** via [OpenNext](https://opennext.js.org/cloudflare) | `wrangler.jsonc`, `open-next.config.ts` |
| Database (posters, orders) | **Turso** (hosted libSQL / SQLite) | Schema in `scripts/schema.sql` |
| Poster images | **Cloudflare R2** bucket `albuquerque-prints-images` | Uploaded from `/admin/posters`, served by `/api/images/*` |
| Next.js page cache | Worker static assets | No extra bucket needed (the app uses no ISR) |
| Payments | **Razorpay** (optional until configured) | Without keys, orders are taken as "Manual payment" |

## Local development

Requires Node.js 22.13+.

```bash
npm install
cp .env.example .env.local      # set ADMIN_PASSWORD; keep TURSO_DATABASE_URL=file:data/store.db
npm run db:setup                # creates tables + seeds starter posters
npm run dev
```

Open `http://localhost:3000`. The admin console is at `/admin/login`.
In `next dev`, the R2 bucket is emulated locally (stored under `.wrangler/`).

Quality checks: `npm run lint` and `npm run build`.

More on running locally (phone testing, OneDrive, testing emails, troubleshooting): [DEVELOPMENT.md](DEVELOPMENT.md).

## One-time production setup

You need free accounts on [Cloudflare](https://dash.cloudflare.com) and [Turso](https://turso.tech).

### 1. Turso database

```bash
# install the Turso CLI: https://docs.turso.tech/cli/installation  (on Windows use WSL, or the Turso web dashboard)
turso auth login
turso db create albuquerque-prints
turso db show --url albuquerque-prints      # → libsql://...
turso db tokens create albuquerque-prints   # → auth token
```

Create the tables and seed data from your machine:

```bash
# PowerShell
$env:TURSO_DATABASE_URL="libsql://..."; $env:TURSO_AUTH_TOKEN="..."; npm run db:setup
```

### 2. Cloudflare R2 buckets

R2 must be enabled once in the Cloudflare dashboard (R2 → Get started). Then:

```bash
npx wrangler login
npx wrangler r2 bucket create albuquerque-prints-images
```

### 3. Deploy

From this machine (Windows needs **Developer Mode** on, because the build creates symlinks):

```bash
npm run deploy
```

Or let Cloudflare build from GitHub instead:

1. Cloudflare dashboard → **Workers & Pages → Create → Import a repository** → pick this repo.
2. Build command: `npx opennextjs-cloudflare build`
3. Deploy command: `npx opennextjs-cloudflare deploy`
4. Every push to `main` then redeploys automatically.

### 4. Secrets

Set these once (they persist across deploys). Each command prompts for the value.
Or keep them in a gitignored `.env.production.local` and upload them all with
`npx wrangler secret bulk` (it takes a JSON file of name/value pairs):

```bash
npx wrangler secret put ADMIN_PASSWORD
npx wrangler secret put TURSO_DATABASE_URL
npx wrangler secret put TURSO_AUTH_TOKEN
```

The site is then live at `https://albuquerque-prints.<your-subdomain>.workers.dev`
(the first deploy can take a few minutes before its SSL certificate is ready).
A custom domain can be added later under the Worker's **Settings → Domains & Routes**.

## Emails (Gmail or Resend)

The site sends two kinds of email, through either:

- **Gmail** (no domain needed, about 500 emails/day): set `SMTP_USER` to the Gmail address and
  `SMTP_PASSWORD` to a Google app password. Sent over SMTP (`smtp.gmail.com:465`) by `src/lib/smtp.ts`,
  which uses `node:tls` and runs on Cloudflare Workers without extra packages. Used when set.
- **[Resend](https://resend.com)** (free: 3,000 emails/month, needs a verified domain): set
  `RESEND_API_KEY` and `EMAIL_FROM`. To switch from Gmail later, remove the two `SMTP_` values.

The emails:

- **Order confirmation** to the customer: order/tracking ID, date, items with prices, subtotal,
  shipping, discount, total, payment method and status, delivery address and a **Track your order**
  button linking to `/track/<tracking ID>` (works on any device, no login).
  Manual-payment orders are emailed when placed; Razorpay orders (including the COD advance) only
  once the payment is verified (`/api/payments/razorpay/verify` or the webhook). Pending, failed and
  cancelled payments get no confirmation.
  Each order is emailed at most once: the `order_emails` table claims it before sending, so the
  verify call, webhook retries and repeated requests cannot send it twice. A failed send is recorded
  (`status = 'failed'`, with the error) and retried by the next trigger; Admin → Orders shows each
  order's email status and has a **Send / Resend email** button.
- **Admin password reset**: "Forgot password?" on `/admin/login` emails a one-time link
  (valid 30 minutes) to the official store email. The new password is stored hashed in the
  database and replaces `ADMIN_PASSWORD`; changing it signs out all admin sessions.

Until these are set, emails are skipped (orders still work) and the reset button explains it is not set up.

1. Gmail: turn on 2-Step Verification for the Gmail account and create an app password.
   Or Resend: create an account, add and verify your domain, then create an API key.
2. Set the values (in `.env.local` for development, as secrets in production):

```bash
npx wrangler secret put SMTP_USER      # Gmail: the Gmail address
npx wrangler secret put SMTP_PASSWORD  # Gmail: the 16-letter app password
npx wrangler secret put RESEND_API_KEY # or Resend instead of the two above
npx wrangler secret put EMAIL_FROM     # e.g. Albuquerque Prints <orders@yourdomain.com>
npx wrangler secret put ADMIN_EMAIL    # official email for reset links (or fill STORE_DETAILS.email)
npx wrangler secret put SITE_URL       # e.g. https://albuquerque-prints.<subdomain>.workers.dev
```

3. Run `npm run db:setup` once against the production database to add the new email and password tables.

## Connecting Razorpay (later)

Everything is already built: checkout, signature verification, webhook, retry for
unfinished payments, and payment status in the admin. It switches on automatically
once the keys exist. The live checklist is at **`/admin/payments`**.

1. Fill in business contact details in `src/constants/storeDetails.ts` and review the
   policy pages (`/policies/terms`, `privacy`, `refunds`, `shipping`, `contact`).
   Razorpay checks these during activation.
2. Create a Razorpay account, then Dashboard → Account & Settings → API Keys (start with **Test mode**).
3. `npx wrangler secret put RAZORPAY_KEY_ID` and `npx wrangler secret put RAZORPAY_KEY_SECRET`
4. Dashboard → Webhooks → add `https://<your-site>/api/payments/razorpay/webhook`
   with events `payment.captured`, `order.paid`, `payment.failed`, then
   `npx wrangler secret put RAZORPAY_WEBHOOK_SECRET` with the same secret.
5. Place a test order; it should show as **paid** in `/admin/orders`. Swap in live keys when activated.

### Order and payment flow

```
Checkout ─► POST /api/orders ─► creates Razorpay order + DB order (status: pending_payment)
        ◄─ Razorpay Checkout opens in the browser
Payment ─► POST /api/payments/razorpay/verify  (HMAC signature check) ─► status: received, payment: paid
Razorpay ─► POST /api/payments/razorpay/webhook (backup if the browser closed early)
```

Prices are always recalculated on the server from the database; the browser's cart prices are never trusted.

## Free-tier limits to watch

- **Workers Free**: 100k requests/day, 10 ms CPU per request, 3 MiB compressed Worker size.
  If a deploy fails on size or pages hit CPU limits, Workers Paid is $5/month.
- **R2**: 10 GB storage free, no egress fees.
- **Turso**: generous free tier for a small store.
- **Cloudflare Images** (used by `next/image` for remote images): free monthly transformation allowance.
