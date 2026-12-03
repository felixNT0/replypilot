# ReplyPilot — Deployment Guide

## Architecture

```
┌─────────────┐      ┌──────────────┐      ┌─────────────┐
│  Next.js    │─────▶│  NestJS API  │─────▶│ Neon PG     │
│  (web :3000)│      │  (api :3002) │      │ (Postgres)  │
└─────────────┘      └──────┬───────┘      └─────────────┘
                            │
              ┌─────────────┼─────────────┐
              ▼             ▼             ▼
        Stripe/Paystack/  WhatsApp     AI (Gemini)
        Flutterwave       Cloud API
```

## Option A — Railway (simplest, both services)

1. **API service**: New → Deploy from GitHub repo → root dir `apps/api`
   - Builder: Dockerfile (`apps/api/Dockerfile`)
   - Port: `3002` (set `PORT` env or Railway detects)
2. **Web service**: New → same repo → root dir `apps/web`
   - Builder: Dockerfile or Nixpacks (Next.js auto-detected)
   - Port: `3000`
3. **Env vars** (API): copy `apps/api/.env.example` values — production `DATABASE_URL`, `JWT_SECRET`, provider keys, `FRONTEND_URL=https://<web-domain>`
4. **Env vars** (Web): `NEXT_PUBLIC_API_URL=https://<api-domain>`

## Option B — Vercel (web) + Railway/Render (api)

- Web → Vercel: import repo, root `apps/web`, framework Next.js auto-detected
- API → Railway/Render with Dockerfile

## Database

- Already on Neon — create/use the `production` branch
- Run `pnpm --filter @replypilot/api prisma db push` (or `migrate deploy`) with production `DATABASE_URL`

## Post-deploy checklist

- [ ] `GET https://<api>/health` → `{"status":"ok","database":"connected"}`
- [ ] Register a test account on the live web URL
- [ ] Configure webhook URLs in Stripe/Paystack/Flutterwave dashboards
- [ ] Configure WhatsApp webhook: `https://<api>/webhooks/whatsapp` + verify token
- [ ] Test one payment end-to-end
- [ ] Send/receive one real WhatsApp message

## Local dev

```bash
pnpm install
pnpm dev:api   # API on :3002
pnpm dev:web   # Web on :3000
```

Env files: `apps/api/.env`, `apps/web/.env.local` (see `.env.example` files).
