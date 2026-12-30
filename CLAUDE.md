# פנקס — digital debt ledger for grocery stores

Seller-only PWA that replaces the paper "הקפה" notebook. Every debt or payment is saved only after the
customer types their 4-digit PIN on the seller's screen. Source of truth for the product: the PRD v2.0
(Hebrew) the owner wrote; key rules are summarized below. UI is **Hebrew only, RTL, ₪**.

## Stack
- Next.js 15 App Router + TypeScript, React 19, Tailwind v4, TanStack Query (polls every ~5s for multi-register sync)
- PostgreSQL + Drizzle ORM (`pg` driver). Our own auth: argon2id (`@node-rs/argon2`) + DB sessions in an httpOnly cookie
- Tests: Vitest with in-memory PGlite (`backend/tests/unit`); Playwright e2e with the installed Google Chrome (`frontend/tests/e2e`)

## Two services
- `backend/` — Next.js app with API routes only, plus the DB, migrations and scripts. Port 4000 locally.
- `frontend/` — Next.js app with the screens. The browser calls `/api/*` on the frontend's own domain and
  `frontend/next.config.ts` forwards it to `BACKEND_URL`, so the session cookie stays first-party and no CORS is needed.
- Each folder has its own `package.json` and lockfile; there is no root package. `@/` means `<folder>/src`.
- `normalizePhone` and `CANCEL_WINDOW_MS` exist in `src/lib/format.ts` of both folders: keep them in sync.

## Setup / commands
Node is not installed system-wide on this machine; it lives in `~/.local/node`. Prefix commands with
`export PATH="$HOME/.local/node/bin:$PATH"`.

```bash
# in backend/  (needs backend/.env, see .env.example)
npm install
npm run db:start      # local Postgres 17 on :5433 (embedded-postgres, data in backend/.pgdata/) — keep running
npm run db:migrate    # apply drizzle/ migrations
npm run seed          # demo store; logins are in the header of scripts/seed.ts
npm run dev           # API on http://localhost:4000
npm test              # ledger unit tests
npm run typecheck && npm run build

# in frontend/
npm install
npm run dev           # app on http://localhost:3000 (forwards /api to :4000)
npm run test:e2e      # browser tests; needs backend db:start running and both folders installed. Starts both apps itself
                      # with its own DB (pinkas_e2e, recreated each run), ports 3100/4100 and build dir .next-e2e
npm run typecheck && npm run build
```
Schema change: edit `backend/src/db/schema.ts` → `npm run db:generate` → `npm run db:migrate`. Never edit generated SQL in `backend/drizzle/`.

## Deployment (Railway)
- One project, environments `production` (branch `main`) and `dev` (branch `dev`), each with services `frontend` and `backend`.
  Root directories are `/frontend` and `/backend`. Build/deploy settings live on the Railway services (`railway.json` is
  deprecated there): build `npm run build`, start `npm start`, health checks `/login` and `/api/health`.
- backend variables: `DATABASE_URL` (secret, Postgres 14+), `PORT` (4000). `npm run db:migrate` is the pre-deploy command, so migrations run before each deploy.
- frontend variable: `BACKEND_URL`, the backend's private Railway address. It is baked in by `next build`, so a change needs a rebuild.
- Only the frontend has a public domain. First visit goes to `/setup`.

## Layout
- `backend/src/server/ledger.ts` — **all balance-changing business logic** (create/cancel transaction, customers, PIN reset). Routes stay thin.
- `backend/src/server/{session,staff,audit,hash,errors,api,rateLimit}.ts` — auth, staff, audit log, error → HTTP mapping, zod helpers
- `backend/app/api/**/route.ts` — JSON API; wrap handlers with `handler()` and validate input with `body(req, zodSchema)`
- `frontend/app/(app)/*` — logged-in screens: `/` register search, `/c/[id]` customer, `/c/new`, `/recent`, `/fund` (anonymous help fund, owner only), `/admin`
- `frontend/app/(app)/c/[id]/statement` + `frontend/src/lib/statement.ts` — customer statement (print / CSV for Excel); the running balance is worked out from active rows, not from `balanceAfter`
- `frontend/src/components/PinOverlay.tsx` — full-screen customer-facing PIN screen (confirm / set-new-PIN / owner override)
- `frontend/src/components/AccessibilityMenu.tsx` + `frontend/src/lib/a11y.ts` — fixed accessibility button/menu (settings in localStorage, applied as `a11y-*` classes on `<html>`, CSS in `frontend/app/globals.css`); public statement at `frontend/app/accessibility`
- `frontend/src/lib/client.ts` — `api()` fetch wrapper and Hebrew error messages (`errorText`) for every `ErrorCode`

## Business rules — do not break
- **BR-01/04:** a transaction (debt or payment) is written only with a valid customer PIN or an owner override, in one DB transaction that locks the customer row (`SELECT … FOR UPDATE`).
- **BR-02:** amounts and dates only, no line items.
- **BR-03:** PINs and passwords are argon2 hashes. Never return `pinHash` / `passwordHash` / `managerPinHash` from an API — use `toPublicCustomer()`.
- **BR-05:** one customer per phone per store (`customers_store_phone_uq`).
- **BR-06:** online only. The service worker caches static assets only, never `/api`.
- Cancel = mark `cancelled`, never delete. Employee + customer PIN within 15 min (`CANCEL_WINDOW_MS`); after that owner override only.
- Staff sign in by account (role) + a 4-digit login code, unique per role and different from the owner code; username + password is the fallback. 10 wrong codes per role in an hour block code login only.
- 5 wrong PINs → locked 5 min. Owner override = owner session, or owner's manager code typed on an employee device. Every override, cancel, PIN reset and failed PIN goes to `audit_log`.
- **Anonymous help fund (עזרה בסתר):** donor (phone + own PIN) → `stores.fundBalance` → customer (owner's manager code, a `payment` with `fromFund`). Never return `donorCustomerId` from an API, write it to `audit_log`, or link a donation to a gift. `/fund` never shows a recipient's name outside the owner's pick/give steps, and employees aren't told a payment came from the fund. Lock order: customer row, then store row.
- Credit limit: a debt over the limit needs an owner override. A payment can't exceed the balance.
- Money is **integer agorot** everywhere (DB and code). Convert only at the edges: `parseShekelsToAgorot`, `formatAgorot`.
- Wrong-PIN state must be committed, so ledger functions *return* an `AppError` from the transaction callback (see `runCommitting`) instead of throwing.

## Conventions
- New error code: add to `ErrorCode` + status map in `backend/src/server/errors.ts` and a Hebrew message in `errorText()`.
- Accessibility (IS 5568 / WCAG 2.0 AA): don't block pinch-zoom, keep the focus ring, give icon-only buttons an `aria-label`, never use color alone. Pages outside `(app)` that must be public go in the middleware matcher exclusion.
- UI text in Hebrew; use logical Tailwind classes (`ms-`, `me-`, `text-end`) for RTL. Numbers/phones get `dir="ltr"` where needed.
- Speed is a product KPI (< 7 s per transaction): keep the register flow at search → amount → PIN, auto-submit on the 4th digit.
- Add a unit test in `backend/tests/unit/ledger.test.ts` for any change to a business rule, and an e2e test in `frontend/tests/e2e/core-flow.spec.ts` for any change to a register flow.
- In e2e tests, tap the on-screen PIN pad (`tapPin`) and scope `getByRole("alert")` to `main` or `dialog`: Next.js adds its own hidden alert element.

## Not built yet (from the PRD)
- Premium: monthly SMS reminders + remote payment link (stub card in `/admin`).
- Offline optimistic queue (post-MVP).
- Rate limiting is in-memory; move to Redis/DB before running several app instances.
