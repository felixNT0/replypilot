# ReplyPilot — Architecture

## High-level

```
┌─────────────────────────────────────────────────────────────┐
│                        CLIENTS                               │
│   Next.js dashboard (:3000)        WhatsApp users            │
└───────┬───────────────────────────────┬─────────────────────┘
        │ HTTPS + Socket.IO              │ WhatsApp Cloud API
        ▼                                 ▼
┌───────────────────┐            ┌──────────────────┐
│   NestJS API      │            │  Meta webhook    │
│   (:3002)         │◀───────────│  /webhooks/wa    │
│                   │            └──────────────────┘
│  ┌─────────────┐  │
│  │ Controllers │  │  21 modules, ~108 endpoints
│  ├─────────────┤  │
│  │ Services    │──┼──▶ Prisma ORM
│  ├─────────────┤  │
│  │ Websockets  │  │  Socket.IO rooms: business:{id}, conv:{id}
│  │ Gateway     │  │
│  └─────────────┘  │
└────────┬──────────┘
         │
         ▼
┌──────────────────┐
│  Neon PostgreSQL │  29 models, serverless, scale-to-zero
└──────────────────┘

External: Stripe · Paystack · Flutterwave · Gemini AI · Meta WhatsApp
```

## Request lifecycle (inbound WhatsApp message)

1. Meta POSTs to `/webhooks/whatsapp`
2. Signature verified (app secret HMAC)
3. `WebhooksService` parses entry → contacts + messages
4. Upserts Contact, finds/creates Conversation (round-robin assigns agent)
5. Creates Message record (INCOMING)
6. Runs automation chain: routing rules → keyword auto-replies → AI auto-reply (if mode=AI and plan allows)
7. Broadcasts `new-message` + `conversation-updated` to business socket room
8. SLA clock: `lastCustomerMessageAt` set; first outbound reply stamps `firstResponseAt`/`slaBreachedAt`

## Request lifecycle (outbound reply)

1. Dashboard POST `/conversations/:id/messages/send`
2. `MessagesService` verifies business access + HUMAN mode
3. Creates Message (OUTGOING, PENDING) → `markFirstResponse()` SLA check
4. `WhatsAppService` sends via Meta Cloud API
5. Status webhooks update message → DELIVERED → READ (drives ✓ ticks)

## Payment lifecycle

1. POST `/billing/businesses/:id/checkout` → provider checkout URL
2. **Path A (webhooks)**: provider POSTs `/billing/webhooks/:provider` → signature verify → idempotent `PaymentEvent` → upsert Subscription
3. **Path B (verify-on-return)**: redirect lands on `/dashboard/billing?checkout=success&{ref}` → frontend calls `/verify-return` → server verifies with provider API → same subscription upsert
4. Plan limits enforced on contacts/broadcasts/team/AI at action time via `BillingService.getPlanLimits`

## Auth flow

- Login/register → JWT access (short) + refresh (long) in **httpOnly cookies**
- `JwtAuthGuard` reads cookie; 401 → frontend silent-refreshes once via `/auth/refresh` → retry
- Logout → clears cookies + revokes refresh token server-side

## Realtime

- Socket.IO gateway, JWT auth on connect
- Rooms: `business:{id}` (all events), `conversation:{id}` (message thread)
- Events: `new-message`, `conversation-updated`, `conversation:typing`

## Data integrity patterns

- **Soft-delete**: `deletedAt` on Contact/Conversation/Message — filtered everywhere
- **Idempotency**: `PaymentEvent` unique eventId; WhatsApp message dedupe by providerMessageId
- **Tenant isolation**: every service calls `verifyBusinessAccess` / `verifyConversationAccess`
- **Plan limits**: enforced server-side in service layer, never trusted from client

## Performance patterns

- `/businesses` cached 5min in sessionStorage (stale-while-revalidate) across all 20 dashboard pages
- Prisma connection pool with `connect_timeout`/`pool_timeout`
- Neon keep-alive cron prevents scale-to-zero stalls
- Frontend fetch timeout 20s; API request timeouts configured
