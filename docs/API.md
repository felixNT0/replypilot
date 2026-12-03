# ReplyPilot — API Reference

Base URL: `http://localhost:3002` (dev) · Auth: httpOnly cookies (`access_token`, `refresh_token`) · Swagger UI: `/api` (dev)

All business-scoped routes require auth + membership. `:businessId` paths verify tenant access.

## Auth — `/auth`

| Method | Path | Description |
|---|---|---|
| POST | `/auth/register` | Register (sets cookies) |
| POST | `/auth/login` | Login (sets cookies) |
| POST | `/auth/logout` | Logout + revoke refresh |
| POST | `/auth/refresh` | Rotate tokens |
| POST | `/auth/forgot-password` | Request reset email |
| POST | `/auth/reset-password` | Complete reset |

## Users — `/users`

| Method | Path | Description |
|---|---|---|
| GET | `/users/me` | Current user profile |
| PUT | `/users/me` | Update profile |

## Businesses — `/businesses`

| Method | Path | Description |
|---|---|---|
| GET | `/businesses/` | List my businesses |
| POST | `/businesses/` | Create business |
| GET | `/businesses/:id` | Get business |
| PUT | `/businesses/:id` | Update (incl. `slaResponseMinutes`) |

## Contacts — `/businesses/:businessId/contacts`

| Method | Path | Description |
|---|---|---|
| GET | `/` | List contacts |
| POST | `/` | Create (plan-limited) |
| POST | `/import` | CSV bulk import |
| GET | `/:id` | Get contact |
| PUT | `/:id` | Update |
| DELETE | `/:id` | Soft-delete |

## Conversations — `/businesses/:businessId/conversations`

| Method | Path | Description |
|---|---|---|
| GET | `/` | List (incl. `sla`, `typingById`) |
| POST | `/` | Create (round-robin assigns) |
| GET | `/:id` | Get with messages |
| PUT | `/:id` | Update status/mode/assignee |
| DELETE | `/:id` | Soft-delete |
| GET | `/:id/export` | JSON transcript export |
| POST | `/:id/csat` | Record CSAT 1-5 |
| POST | `/:id/typing` | Typing signal (collision detection) |
| POST | `/:id/takeover` | Human takeover from AI |
| POST | `/:id/resume-ai` | Resume AI mode |
| GET | `/:id/notes` | List internal notes |
| POST | `/:id/notes` | Add note |
| DELETE | `/:id/notes/:noteId` | Delete note |

## Messages — `/businesses/:businessId/conversations/:conversationId/messages`

| Method | Path | Description |
|---|---|---|
| GET | `/` | List messages |
| POST | `/` | Create record |
| POST | `/send` | Send text via WhatsApp |
| POST | `/send-media` | Send media via WhatsApp |

## WhatsApp — `/businesses/:businessId/whatsapp`

| Method | Path | Description |
|---|---|---|
| GET | `/account` | Account status |
| POST | `/account` | Connect account |
| PUT | `/account` | Update credentials |
| DELETE | `/account` | Disconnect |
| GET/POST | `/webhooks/whatsapp` | Meta webhook (verify + events) |

## Templates — `/businesses/:businessId/templates`

GET/POST `/` · GET/PUT/DELETE `/:id`

## Auto-Replies — `/businesses/:businessId/auto-replies`

GET/POST `/` · GET/PUT/DELETE `/:id` · plus `/faqs` CRUD (same controller family)

## Routing — `/businesses/:businessId/routing`

GET/POST `/` · GET/PUT/DELETE `/:id` · POST `/evaluate`

## Segmentation — `/businesses/:businessId/segmentation`

| Method | Path | Description |
|---|---|---|
| GET/POST | `/tags` | List/create tags |
| PUT/DELETE | `/tags/:id` | Update/delete tag |
| GET/POST | `/groups` | List/create groups |
| PUT/DELETE | `/groups/:id` | Update/delete group |
| POST/DELETE | `/contacts/:contactId/tags/:tagId` | Assign/unassign tag |
| POST/DELETE | `/contacts/:contactId/groups/:groupId` | Assign/unassign group |

## Broadcasts — `/businesses/:businessId/broadcasts`

GET/POST `/` · GET/PUT/DELETE `/:id` · POST `/:id/send` (quota-enforced)

## Interactive — `/businesses/:businessId/interactive`

GET/POST `/` · GET/PUT/DELETE `/:id` · POST `/:id/send`

## Media — `/businesses/:businessId/media`

GET/POST `/` · POST `/upload` · GET/DELETE `/:id`

## Team — `/businesses/:businessId/team`

| Method | Path | Description |
|---|---|---|
| GET | `/members` | List members |
| GET/POST | `/invites` | List/create invites |
| PUT/DELETE | `/invites/:id` | Update/revoke invite |

## Analytics — `/businesses/:businessId/analytics`

GET `/overview`

## AI — `/ai`

| Method | Path | Description |
|---|---|---|
| POST | `/generate` | Generate AI reply |
| POST | `/sentiment` | Message sentiment |
| POST | `/conversation-sentiment` | Conversation sentiment |
| POST | `/insights` | Conversation insights |
| POST | `/translate` | Translate text |

## Data Requests (GDPR) — `/businesses/:businessId/data-requests`

GET/POST `/` · GET/PUT/DELETE `/:id` · POST `/:id/process`

## Billing — `/billing`

| Method | Path | Description |
|---|---|---|
| GET | `/plans` | Available plans |
| GET | `/businesses/:businessId/subscription` | Current subscription |
| POST | `/businesses/:businessId/checkout` | Create checkout `{planKey, provider}` |
| GET | `/businesses/:businessId/verify-return` | Verify payment on redirect return |
| POST | `/businesses/:businessId/cancel` | Cancel subscription |
| POST | `/webhooks/:provider` | Provider webhook (stripe/paystack/flutterwave) |

## Health

GET `/health` → `{status, checks:{database}}`

## WebSockets (Socket.IO)

| Event | Direction | Description |
|---|---|---|
| `join-business` / `leave-business` | client→server | Subscribe to business room |
| `join-conversation` | client→server | Subscribe to conversation |
| `new-message` | server→client | Incoming/outgoing message |
| `conversation-updated` | server→client | Conversation state change |
| `conversation:typing` | server→client | Agent typing signal |
