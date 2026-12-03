# ReplyPilot — Complete Feature Catalog

Every feature in the product, grouped by module. Status: ✅ shipped & tested · 🟡 partial · ❌ not built.

## Communication

| Feature | Status | Details |
|---|---|---|
| Shared inbox | ✅ | Multi-conversation chat UI, realtime via Socket.IO |
| Message send/receive | ✅ | Text + media (image/video/audio/docs) |
| Delivery receipts | ✅ | ✓ sent / ✓✓ delivered / blue ✓✓ read from WhatsApp status webhooks |
| Internal notes | ✅ | Per-conversation team notes, separate from customer thread |
| Quick replies | ✅ | ⚡ button inserts template content into composer |
| Templates | ✅ | CRUD, categories, variables |
| Interactive messages | ✅ | Buttons + lists sent to customers |
| Auto-translation | ✅ | Translate inbound/outbound messages |
| Media library | ✅ | Upload, list, attach to messages |

## AI

| Feature | Status | Details |
|---|---|---|
| AI auto-replies | ✅ | Gemini-powered, plan-gated (`aiRepliesEnabled`) |
| Human takeover / resume | ✅ | Mode switch per conversation |
| AI insights | ✅ | Conversation analysis endpoint |
| Sentiment analysis | ✅ | Per-message + conversation-level |
| AI test playground | ✅ | `/dashboard/ai-test` |
| Knowledge base | ✅ | KnowledgeSource + FAQ models feed AI context |

## Automation

| Feature | Status | Details |
|---|---|---|
| Keyword auto-replies | ✅ | Pattern → response rules |
| FAQs | ✅ | Structured Q&A for auto-reply matching |
| Routing rules | ✅ | Rule engine + evaluate endpoint |
| Round-robin assignment | ✅ | New conversations → least-loaded member |
| SLA tracking | ✅ | `firstResponseAt`, `slaBreachedAt`, per-business `slaResponseMinutes`, red badge in inbox |
| Collision detection | ✅ | Typing signals over websockets → "someone is replying" warning |

## Team & Collaboration

| Feature | Status | Details |
|---|---|---|
| Team members | ✅ | List, roles (OWNER/ADMIN/AGENT) |
| Invites | ✅ | Email invites, accept flow, seat limits per plan |
| CSAT rating | ✅ | ★1-5 picker in inbox header, stored per conversation |
| Conversation export | ✅ | JSON transcript download |

## Contacts & CRM

| Feature | Status | Details |
|---|---|---|
| Contact CRUD | ✅ | Plan-limited (`maxContacts`) |
| CSV import | ✅ | `phone,name` rows, header detection, dedupe upsert, 1000-row cap |
| Segmentation | ✅ | Tags + groups, assign/unassign |
| Soft-delete | ✅ | Contacts/conversations/messages tombstoned |

## Analytics & Reports

| Feature | Status | Details |
|---|---|---|
| Analytics overview | ✅ | Totals, charts, trends |
| Reports page | ✅ | Report views |
| Conversation history | ✅ | Filterable history |
| Audit log | ✅ | `AuditLog` model records mutations |

## Broadcasts

| Feature | Status | Details |
|---|---|---|
| Campaigns | ✅ | Draft → send flow, audience selection |
| Quota enforcement | ✅ | `maxBroadcastsPerMonth` per plan |
| Send tracking | ✅ | Recipient counts, status |

## Billing & Subscriptions

| Feature | Status | Details |
|---|---|---|
| Multi-provider checkout | ✅ | Stripe, Paystack, Flutterwave |
| Recurring billing | ✅ | Provider-side subscriptions/plans |
| Webhooks | ✅ | Signature-verified, idempotent `PaymentEvent` |
| Verify-on-return | ✅ | Fallback activation when webhooks unreachable (localhost) |
| Plan limits | ✅ | Contacts, broadcasts, team seats, AI replies enforced server-side |
| Cancel | ✅ | `cancelAtPeriodEnd` flow |
| Real payment proven | ✅ | Paystack ₦25,000 test payment → Starter ACTIVE |

## Privacy & Compliance

| Feature | Status | Details |
|---|---|---|
| GDPR data requests | ✅ | Export/delete requests, process flow |
| Soft-delete | ✅ | Recoverable deletion across entities |
| Tenant isolation | ✅ | Every query scoped by `businessId`, IDOR fixes applied |

## Platform

| Feature | Status | Details |
|---|---|---|
| Realtime | ✅ | Socket.IO rooms per business/conversation |
| Auth | ✅ | httpOnly cookie JWT, refresh rotation, silent refresh |
| Dark/light mode | ✅ | WhatsApp-themed tokens, contrast-audited |
| Responsive | ✅ | Mobile-first, sidebar drawer, scrollable tables |
| Loading states | ✅ | Route skeletons + per-page skeletons + timeouts |
| Error pages | ✅ | `not-found`, `error`, `global-error` |
| SEO | ✅ | OG tags, sitemap, robots, JSON-LD, favicon |
| Security headers | ✅ | CSP (tightened), HSTS, COOP/CORP, nosniff |
| Health check | ✅ | `/health` with DB status |

## Not built (evaluated, deferred)

| Feature | Reason |
|---|---|
| WhatsApp template sends outside 24h window | Needs approved template IDs — Meta-dependent |
| CSAT in aggregate reports | Per-conversation only today |
| SLA breach notifications (email/Slack) | No notification channel wired |
| Audit-log viewer UI | Data captured, no page yet |
| Multi-language dashboard | English only |
| Customer-facing CSAT link | Agent-recorded only |
