# ReplyPilot — Remaining Work

Everything code-side is complete. What remains is deployment and external approvals.

## 1. Deployment (biggest item)

- [ ] Choose host: Railway / Fly.io / Render (API) + Vercel (web) — or single-host both
- [ ] Deploy API (Dockerfile exists at `apps/api/Dockerfile`)
- [ ] Deploy web (Next.js — Vercel or Docker)
- [ ] Set production env vars (see `apps/api/.env.example`, `apps/web/.env.example`)
- [ ] Run `prisma db push` / migrations against production Neon branch
- [ ] Point webhook URLs at deployed API:
  - Stripe → `https://<api>/billing/webhooks/stripe`
  - Paystack → `https://<api>/billing/webhooks/paystack`
  - Flutterwave → `https://<api>/billing/webhooks/flutterwave`
  - WhatsApp → `https://<api>/webhooks/whatsapp`
- [ ] Update `FRONTEND_URL` and provider dashboard callback URLs
- [ ] Swap test payment keys → live keys
- [ ] Load test against deployed infra

## 2. Meta / WhatsApp

- [ ] Meta app review for production messaging (waba, permissions, webhook verify)
- [ ] Configure WhatsApp Business number + access token in production
- [ ] Test real inbound + outbound message round-trip

## 3. Email

- [ ] SMTP credentials (Resend / SES / SendGrid) for password-reset emails
- [ ] Verify `MAIL_*` env vars

## 4. Optional enhancements (diminishing returns)

- [ ] CSAT surfaced in reports/analytics aggregates (currently per-conversation only)
- [ ] SLA breach alerts (email/Slack notification)
- [ ] WhatsApp template message sends for broadcasts outside 24h window
- [ ] Audit-log viewer page in dashboard
- [ ] Per-page custom skeletons (route-level generic loader already exists)
- [ ] Multi-language dashboard UI
- [ ] Customer-facing CSAT survey link (currently agent-recorded)

## 5. Known local-only limitations

- Payment webhooks can't reach `localhost` → verify-on-return covers activation, but **renewals/cancellations only process via webhooks** → works fully once deployed
- Neon scale-to-zero cold starts (~1s wake) — mitigated by keep-alive cron + timeouts
