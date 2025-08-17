# Stripe Payments Starter — Next.js 14 + Prisma + Stripe

A complete, production‑ready payments module supporting one‑time payments (Checkout + Payment Element), subscriptions, robust webhooks, and a minimal admin dashboard.

## Tech

- **Frontend**: Next.js 14 (App Router), TypeScript, Tailwind, shadcn‑style minimal UI
- **Backend**: Next.js Route Handlers (Node runtime)
- **DB/ORM**: PostgreSQL + Prisma
- **Payments**: Stripe official SDKs (server & client). Checkout + Payment Element + Payment Request (Apple/Google Pay)
- **Auth (admin)**: simple cookie login (email/password from env)
- **Infra**: Docker Compose (web + Postgres)
- **Testing**: Jest + Playwright

## Environment

Copy `.env.example` to `.env.local` and fill the values.

```bash
cp .env.example .env.local
```

**Keys**

```
STRIPE_SECRET_KEY=sk_test_...
STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
NEXT_PUBLIC_APP_URL=http://localhost:3000
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=change-me-strong
DATABASE_URL=postgresql://postgres:postgres@db:5432/payments
DEFAULT_CURRENCY=USD
ALLOWED_COUNTRIES=US,GB,DE,DK,SE
```

## Run locally

```bash
docker compose up -d db
npm install
npx prisma migrate dev --name init
npm run dev
```

In another terminal, run Stripe CLI to forward webhooks:

```bash
stripe listen --forward-to localhost:3000/api/webhooks/stripe
```

> Tip: add `--events checkout.session.completed,payment_intent.succeeded,payment_intent.payment_failed,invoice.paid,invoice.payment_failed,customer.subscription.created,customer.subscription.updated,customer.subscription.deleted,charge.dispute.created`

Open http://localhost:3000

- Click **Buy with Checkout** → complete with Stripe test card (e.g., `4242 4242 4242 4242`, any future date, any CVC, any ZIP).
- Or use **Embedded checkout** via `/checkout`.

## Subscriptions

Set these env vars (or run the seed below):

```
NEXT_PUBLIC_PRICE_BASIC=price_...
NEXT_PUBLIC_PRICE_PRO=price_...
NEXT_PUBLIC_PRICE_PREMIUM=price_...
```

Then on the home page click a plan.

### Stripe Customer Portal

Open `/account` and click **Manage billing** to open the hosted portal.

## Seed Stripe (optional)

Creates a one-time product and three monthly prices and writes IDs into `.env.local`:

```bash
npm run stripe:seed
```

## Admin Dashboard

Open `/admin` → login with `ADMIN_EMAIL` / `ADMIN_PASSWORD`.

- View **Orders**, **Subscriptions**, **Events**
- Actions: **Refund**, **Cancel**, **Reprocess event**

CSRF protection is required for admin actions. The login response sets a `csrf_token` cookie; forms include it as a hidden field.

## Data Model (Prisma)

- `Customer` — maps to Stripe customer
- `Order` — records the one-time purchase intent + status and PI/Session IDs
- `Subscription` — plan and status
- `WebhookEvent` — persisted Stripe events (payload JSON), process state, replay count
- `IdempotencyKey` — reserverd for external idempotency tracking (Stripe requests already include per‑operation keys)

## Webhooks

- Verifies `stripe-signature` with `STRIPE_WEBHOOK_SECRET`
- Persists events to DB
- De‑dupes by `stripeEventId`
- Processes:
  - `checkout.session.completed` (create subscription row if needed)
  - `payment_intent.succeeded` / `payment_intent.payment_failed` (update Orders)
  - `invoice.paid` (stores invoice PDF URL)
  - `customer.subscription.*` (sync subscription status)
  - `charge.dispute.created` (logged; customize as needed)
- Admin can **Reprocess** any stored event

## Taxes, Invoicing, Receipts

- Toggle **Stripe Tax** via `TAX_ENABLED=yes` to enable automatic tax on Checkout
- Email receipts enabled in Stripe Dashboard
- Subscription invoices saved with `invoicePdfUrl` (from `invoice.paid`)

## Currencies & Countries

- `DEFAULT_CURRENCY` (default `USD`)
- `ALLOWED_COUNTRIES` controls Checkout availability (not strictly enforced client‑side in this starter)

## Tests

- **Unit**: `npm test`
- **E2E**: `npm run e2e` (basic smoke that the landing renders). Full payment automation is not included due to 3DS/bank flows; use Stripe CLI test flows to validate end‑to‑end.

## Deploy

- **Vercel**: Frontend + route handlers. Ensure **Edge is disabled** for the webhook (uses Node runtime).
- **Database**: Use a managed Postgres (Neon, Supabase, RDS, etc.). Update `DATABASE_URL`.
- **Webhook URL**: Set to `https://yourdomain.com/api/webhooks/stripe` in Stripe dashboard.
- **Env**: Set all keys (`STRIPE_SECRET_KEY`, `STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET`, price IDs).

### Go‑Live Checklist

- [ ] Replace test keys with live keys.
- [ ] Replace price IDs with live price IDs.
- [ ] Update `NEXT_PUBLIC_APP_URL` to your domain.
- [ ] Verify webhook endpoint in Stripe (live mode).
- [ ] Review email receipt settings and Tax settings in Dashboard.
- [ ] Run a real $1.00 test in live mode.
- [ ] Update `ADMIN_PASSWORD` to a strong secret and rotate JWT secret if you change auth.

## Switching to Live

No code changes required—just swap keys and price IDs in env and redeploy.

## Sample Cards

- 4242 4242 4242 4242 — Visa (succeeds)
- 4000 0027 6000 3184 — Requires 3DS
- 4000 0000 0000 9995 — Insufficient funds (fails)

---

**License**: MIT
