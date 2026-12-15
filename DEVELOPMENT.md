# Development guide

How to run Wallfy Arts (the `albuquerque-prints` repo) on your own machine, and what to watch out for.
For production setup (Turso, R2, secrets, deploy) see [README.md](README.md).

## Quick start

Requires Node.js 22.13+.

```bash
npm install
cp .env.example .env.local   # set ADMIN_PASSWORD; keep TURSO_DATABASE_URL=file:data/store.db
npm run db:setup             # creates/updates tables and seeds starter posters
npm run dev
```

- Store: http://localhost:3000
- Admin: http://localhost:3000/admin/login (password = `ADMIN_PASSWORD` from `.env.local`)

## Before you start: keep the project out of OneDrive

If the project folder is inside OneDrive (for example `Documents\projects`), OneDrive keeps writing
`desktop.ini` files into `node_modules` and `.next`. Turbopack treats each one as a code change, so
the dev server logs `Turbopack has seen frequent file updates and is waiting for the filesystem to settle`
and pages compile slowly or stall. OneDrive can also lock build files.

Move the project to a folder OneDrive does not sync, for example `C:\dev`:

```powershell
# stop the dev server first (Ctrl+C)
robocopy "<current project folder>" "C:\dev\albuquerque-prints" /E /XD node_modules .next .wrangler .open-next
cd C:\dev\albuquerque-prints
npm install
```

This copies `.git`, `.env.local` and `data/store.db` too. If you cannot move it, pause OneDrive
syncing while you work.

## Two ways to run locally

| Command | Runs in | Reads secrets from | Use it for |
|---|---|---|---|
| `npm run dev` | Node.js, with hot reload | `.env.local` | Everyday work |
| `npm run preview` | Cloudflare's local Workers runtime (the same runtime as production) | `.dev.vars` | Checking a change behaves the same as it will on Cloudflare before you deploy |

`npm run preview` cannot open a `file:` database. In `.dev.vars`, point `TURSO_DATABASE_URL`
at a Turso database (see `.dev.vars.example`).

## Opening the site from a phone or another device

`npm run dev` prints a **Network** address such as `http://192.168.1.8:3000`. Open it from a phone on
the same Wi-Fi to test the mobile layout.

Next.js blocks its live-reload websocket (`/_next/hmr`) for any address except `localhost` unless it is
listed in `allowedDevOrigins`. `next.config.ts` allows `192.168.*.*` (typical home networks), so live
reload works there. If your network uses another range (for example `10.0.0.x`), add it:

```ts
allowedDevOrigins: ["192.168.*.*", "10.*.*.*"],
```

Restart `npm run dev` after changing `next.config.ts`.

## Environment variables for development

All of these go in `.env.local`. Only `ADMIN_PASSWORD` and `TURSO_DATABASE_URL` are required; the rest
can stay empty and the feature they enable is skipped.

| Variable | Local value | Without it |
|---|---|---|
| `ADMIN_PASSWORD` | any password you choose | you cannot log in to `/admin` |
| `TURSO_DATABASE_URL` | `file:data/store.db` | the app cannot start |
| `TURSO_AUTH_TOKEN` | empty for a `file:` database | — |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | `rzp_test_…` test keys | checkout takes orders as "Manual payment" |
| `SMTP_USER`, `SMTP_PASSWORD` | a Gmail address and its Google app password (no domain needed, ~500/day) | Resend is used if set up, otherwise emails are skipped |
| `RESEND_API_KEY`, `EMAIL_FROM` | your Resend key and a sender on a verified domain | order emails are skipped; a warning is logged |
| `ADMIN_EMAIL` | the inbox that should get reset links | falls back to `STORE_DETAILS.email` |
| `SITE_URL` | leave empty | links in emails use the address of the request (`http://localhost:3000`) |
| `PINCODE_API_URL` | leave empty | uses `https://api.postalpincode.in/pincode` for checkout PIN lookup |
| `IMAGE_FALLBACK_ORIGIN` | the live site URL | poster photos uploaded on the live site show as missing locally |

`.env.local`, `.dev.vars` and `data/` are git-ignored: never commit real keys or the local database.

## Local data

- **Database**: `data/store.db`, a SQLite file. Run `npm run db:setup` again after pulling changes to
  `scripts/schema.sql`. It adds new tables and columns (such as `posters.images`) without deleting data.
- **Poster photos**: uploads from `/admin/posters` go to a local stand-in for the R2 bucket under
  `.wrangler/`. With `IMAGE_FALLBACK_ORIGIN` set, photos that are not stored locally are loaded from that site.
- **Fresh start**: stop the dev server, delete `data/store.db`, run `npm run db:setup`.

## Testing the email features locally

Both email features need either `SMTP_USER` and `SMTP_PASSWORD` (Gmail), or `RESEND_API_KEY` and
`EMAIL_FROM` (Resend), in `.env.local`. Gmail wins when both are set.

- **Order confirmation**: place an order with your own email address. It is sent once per order
  (recorded in the `order_emails` table). Manual-payment orders are emailed when placed; Razorpay
  orders once the payment is confirmed. If emails are not configured, the terminal shows
  `confirmation email skipped`. Admin → Orders shows each order's email status (sent / failed, with
  the error) and can send it again.
- **Admin password reset**: click "Forgot password?" on `/admin/login`. The link goes to `ADMIN_EMAIL`
  (or `STORE_DETAILS.email`), is valid for 30 minutes, and a new one can be requested once a minute.

After a reset, the new password is stored (hashed) in the `admin_settings` table and **replaces
`ADMIN_PASSWORD`** for that database. If you lose a local admin password, delete that row to go back to
`ADMIN_PASSWORD`:

```sql
DELETE FROM admin_settings WHERE key = 'password_hash';
```

## Store details and icons

- Contact details shown in the footer and on the policy pages live in
  [src/constants/storeDetails.ts](src/constants/storeDetails.ts). Leave a field empty to hide it.
- Icons come from `lucide-react`. Version 1.x no longer includes brand logos, so the Instagram icon in
  [src/components/layout/Footer.tsx](src/components/layout/Footer.tsx) is a small inline SVG
  (`InstagramIcon`). Add other brand icons the same way.

## Checks before you push

```bash
npx tsc --noEmit   # type-check
npm run lint
npm run build      # optional: full production build
```

## Git workflow

- Branch from `main` for each change (`feature/<topic>`), then open a pull request into `main`.
- Pushing to `main` may deploy the site if Cloudflare is connected to the repository, so merge only
  finished work.
- If git says `Author identity unknown`, set your name and email for this repository:
  `git config user.name "<name>"` and `git config user.email "<email>"`.

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| Browser console: websocket to `/_next/hmr` fails; page does not update after edits | Site opened through an address not in `allowedDevOrigins` | Use `http://localhost:3000`, or add the address to `allowedDevOrigins` and restart |
| `Turbopack has seen frequent file updates…` repeated; slow compiles | OneDrive syncing the project folder | Move the project out of OneDrive (see above) |
| `Another next dev server is already running` | A dev server is already open in another terminal | Use that one, or stop it (`taskkill /PID <pid> /F`, the PID is in the message) |
| `TURSO_DATABASE_URL is not set` | Missing `.env.local` | `cp .env.example .env.local` |
| `no such column: images` or `no such table: order_emails` | Local database older than the schema | `npm run db:setup` |
| Poster photos missing locally | Photos were uploaded on the live site, not locally | Set `IMAGE_FALLBACK_ORIGIN` to the live site URL |
| Admin password from `.env.local` is rejected | A password reset stored a new password in the database | Use the reset password, or delete the `password_hash` row (see above) |
