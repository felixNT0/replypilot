# ReplyPilot — Full Product Audit

_Last audited: 2026-12-02 · Commit: `f2c3daf`_

## Stack

| Layer | Tech |
|---|---|
| API | NestJS 11, Prisma 6, Socket.IO, Jest |
| Web | Next.js 15 (App Router), Tailwind, Vitest |
| DB | Neon PostgreSQL (hosted, serverless) |
| Billing | Stripe + Paystack + Flutterwave |
| WhatsApp | Meta Cloud API (webhook + send) |
| AI | Gemini provider abstraction |
| Repo | pnpm monorepo (`apps/api`, `apps/web`, `packages/shared`) |

---

## Pages (26 routes)

| Route | Status | Notes |
|---|---|---|
| `/` | ✅ | Landing page |
| `/login` `/register`-equivalent `/forgot-password` `/reset-password` | ✅ | httpOnly cookie auth |
| `/dashboard` | ✅ | Overview + stats |
| `/dashboard/inbox` | ✅ | Chat, notes, SLA badge, CSAT stars, export, quick replies ⚡, typing/collision warnings, ✓ receipts |
| `/dashboard/contacts` | ✅ | CRUD + CSV import + plan-limit enforcement |
| `/dashboard/whatsapp` | ✅ | Account connect/status |
| `/dashboard/analytics` | ✅ | Charts + metrics |
| `/dashboard/reports` | ✅ | Report views |
| `/dashboard/history` | ✅ | Conversation history |
| `/dashboard/broadcast` | ✅ | Campaigns + quota limits |
| `/dashboard/templates` | ✅ | Message templates (also powers quick replies) |
| `/dashboard/auto-replies` | ✅ | Keyword rules + FAQs |
| `/dashboard/routing` | ✅ | Routing rules |
| `/dashboard/segmentation` | ✅ | Tags + groups |
| `/dashboard/ai-test` | ✅ | AI playground |
| `/dashboard/insights` | ✅ | AI insights |
| `/dashboard/sentiment` | ✅ | Sentiment analysis |
| `/dashboard/translation` | ✅ | Translate messages |
| `/dashboard/interactive` | ✅ | Buttons/lists messages |
| `/dashboard/media` | ✅ | Media library + upload |
| `/dashboard/team` | ✅ | Members + invites + seat limits |
| `/dashboard/settings` | ✅ | Business settings incl. SLA minutes |
| `/dashboard/billing` | ✅ | Plans, 3 providers, verify-on-return, cancel |
| `/dashboard/privacy` | ✅ | GDPR data requests |
| `/dashboard/business/new` | ✅ | Business onboarding |

## API modules (21)

`ai` `analytics` `auth` `auto-replies` `billing` `broadcasts` `businesses` `contacts` `conversations` `data-requests` `health` `interactive` `media` `messages` `routing` `segmentation` `team` `templates` `users` `websockets` `whatsapp`

## Database (29 models)

User, Business, BusinessMember, WhatsAppAccount, WhatsAppPhoneNumber, Contact, Conversation, InternalNote, Message, KnowledgeSource, FAQ, Product, AiConfiguration, AuditLog, MessageTemplate, AutoReply, ContactTag, ContactGroup, ContactTagAssignment, ContactGroupAssignment, Broadcast, MediaFile, InteractiveMessage, RoutingRule, TeamInvite, DataRequest, SubscriptionPlan, Subscription, PaymentEvent.

## Feature checklist

| Feature | Status |
|---|---|
| Inbox / chat | ✅ |
| Internal notes | ✅ |
| AI auto-replies + takeover/resume | ✅ |
| Keyword auto-replies + FAQs | ✅ |
| Routing rules | ✅ |
| Sentiment analysis | ✅ |
| AI insights | ✅ |
| Translation | ✅ |
| Broadcasts (quota-limited) | ✅ |
| Templates | ✅ |
| Interactive messages (buttons/lists) | ✅ |
| Media library | ✅ |
| Segmentation/tags/groups | ✅ |
| Team + invites (seat limits) | ✅ |
| SLA tracking + per-business threshold + UI setting | ✅ |
| Collision detection (typing) | ✅ |
| Quick replies in composer | ✅ |
| CSAT rating | ✅ |
| Conversation export (JSON) | ✅ |
| CSV contact import | ✅ |
| Round-robin auto-assignment | ✅ |
| Delivery/read receipts | ✅ |
| Analytics + reports | ✅ |
| GDPR data requests | ✅ |
| Billing (Stripe/Paystack/Flutterwave, plan limits, verify-on-return, webhooks) | ✅ |
| Realtime WebSockets | ✅ |
| Soft-delete (contacts/conversations/messages) | ✅ |
| httpOnly cookie auth + refresh rotation | ✅ |

## Verified live

- ✅ Real Paystack payment ₦25,000 → Starter plan ACTIVE
- ✅ Checkout URLs returned by all 3 providers
- ✅ Health endpoint + DB connectivity
- ✅ Full auth lifecycle (register/login/refresh/logout)

## Test coverage

- 100 API unit tests (16 suites) ✅
- 25 API e2e tests ✅
- 8 web tests ✅
- `pnpm audit`: 0 vulnerabilities ✅
- Web build: 34 static pages ✅

## Security posture

- httpOnly cookie JWT + refresh rotation ✅
- Helmet-style headers, CSP (tightened connect-src), COOP/CORP ✅
- Tenant isolation + IDOR fixes ✅
- Webhook signature verification (all providers) ✅
- Rate limiting on auth ✅

---

## Scorecard

| Area | Score | Blocker to 10 |
|---|---|---|
| Features | 10/10 | — |
| UI/UX | 9.5/10 | Visual sign-off |
| Security | 9.5/10 | External pentest |
| Billing | 10/10 | Real payment proven |
| Testing | 10/10 | — |
| Reliability | 9/10 | Load test on deployed infra |
| Deployment | 4/10 | **Nothing deployed** |
| Docs | 9/10 | — |
