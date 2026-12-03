# Changelog

All notable changes to ReplyPilot. Format: date — summary.

## 2026-12-02

- **`f2c3daf`** — SLA settings UI, CSV contact import, conversation export, round-robin assignment, CSAT ratings, delivery receipts
- **`7eab712`** — SLA tracking (firstResponseAt/breach), collision detection (typing), quick replies in composer
- **`7cb4f77`** — Fix verify-on-return race (businessId not loaded); manually activated real Paystack payment
- **`e3f2cde`** — `/businesses` sessionStorage cache across all dashboard pages (faster navigation)
- **`9a61dd5` / `00c8bb8`** — Fix select dropdown right-padding (specificity vs Tailwind)
- **`841d820`** — Test coverage for billing verify + plan-limit enforcement
- **`5f8761c`** — Verify-on-return fallback: subscriptions activate without webhooks (localhost-friendly)
- **`ef44875`** — Route-level loading skeleton + tighter CSP connect-src
- **`b2434b7` / `c43c086`** — Billing page: no-business/empty-plans states, provider-labeled CTAs
- **`26c1c40`** — Enforce plan limits: broadcasts, team seats, AI replies
- **`d0a398a`** — DB keep-alive ping for Neon scale-to-zero
- **`5eb0fea` / `0934835`** — Fix infinite loading: API timeout + DB conn timeouts
- **`0984f7e`** — Paystack recurring fix, soft-delete conversations/messages, IDOR fix
- **`cad45b3`** — Logout loop fix, Nest 11 upgrade, zero known vulnerabilities
- **`5d0dda9`** — httpOnly cookie auth, Flutterwave recurring, skeleton loaders, ws+load tests

## Earlier (condensed)

- Multi-provider billing (Stripe/Paystack/Flutterwave), SEO/OG/sitemap, UX overhaul (sidebar, mobile inbox, password reset), security hardening, e2e suite, object storage, refresh tokens, audit log, realtime websockets
