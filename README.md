# ReplyPilot

AI-powered WhatsApp customer communication platform with advanced analytics, automation, and team collaboration features.

## Features

### Core Features
- **Inbox Management** - Real-time WhatsApp conversation management
- **AI Assistant** - Gemini-powered AI responses
- **WhatsApp Integration** - Meta WhatsApp Business API
- **Authentication** - JWT-based user authentication
- **Multi-business Support** - Manage multiple businesses

### Advanced Features
- **Analytics Dashboard** - Conversation metrics, sentiment analysis, performance charts
- **Message Templates** - Reusable templates with variables and categories
- **Auto-Replies & FAQs** - Keyword-based automatic responses
- **Contact Segmentation** - Tags, groups, and contact organization
- **Conversation History** - Search, filter, and export conversations
- **Team Management** - Role-based access control and invites
- **Broadcast Messages** - Bulk messaging with scheduling
- **Media Library** - Upload and manage images, documents, audio, video
- **Interactive Messages** - Buttons, lists, and call-to-action messages
- **Reports & Analytics** - Custom reports with export functionality
- **Privacy & GDPR** - Data retention, consent management, data requests
- **Sentiment Analysis** - AI-powered sentiment detection
- **Smart Routing** - Auto-assign conversations based on rules
- **Translation Service** - Multi-language translation support
- **AI Insights** - Recommendations, trends, and alerts

## Tech Stack

### Frontend
- **Next.js 15** - React framework with App Router
- **TypeScript** - Type-safe development
- **Tailwind CSS** - Utility-first styling
- **next-themes** - Dark/light mode support
- **Socket.io** - Real-time communication

### Backend
- **NestJS** - Node.js framework
- **TypeScript** - Type-safe development
- **Prisma** - Database ORM
- **PostgreSQL** - Database (Supabase/Neon)
- **JWT** - Authentication
- **Gemini API** - AI integration

### Database
- **PostgreSQL** - Primary database
- **Supabase** - Hosted PostgreSQL
- **Neon** - Serverless PostgreSQL alternative

## Project Structure

```
replypilot/
├── apps/
│   ├── web/                 # Next.js frontend
│   │   ├── src/
│   │   │   ├── app/        # App Router pages
│   │   │   ├── components/ # React components
│   │   │   ├── context/    # React contexts
│   │   │   └── lib/        # Utilities
│   │   └── package.json
│   └── api/                 # NestJS backend
│       ├── src/
│       │   ├── modules/    # Feature modules
│       │   ├── common/     # Shared code
│       │   └── main.ts     # Entry point
│       ├── prisma/         # Database schema
│       └── package.json
├── package.json            # Root package.json
└── pnpm-workspace.yaml     # pnpm workspace config
```

## Getting Started

### Prerequisites
- Node.js 18+
- pnpm
- PostgreSQL database (Supabase or Neon)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/felixNT0/replypilot.git
   cd replypilot
   ```

2. **Install dependencies**
   ```bash
   pnpm install
   ```

3. **Set up environment variables**

   Create `.env` file in `apps/api/`:
   ```env
   NODE_ENV=development
   PORT=3002
   DATABASE_URL=postgresql://user:password@host:port/database
   FRONTEND_URL=http://localhost:3000
   JWT_SECRET=your-secret-key
   JWT_EXPIRES_IN=7d
   META_APP_SECRET=your-meta-app-secret
   META_VERIFY_TOKEN=your-verify-token
   WHATSAPP_ACCESS_TOKEN=your-access-token
   WHATSAPP_PHONE_NUMBER_ID=your-phone-id
   WHATSAPP_BUSINESS_ACCOUNT_ID=your-business-id
   WHATSAPP_API_VERSION=v26.0
   GEMINI_API_KEY=your-gemini-api-key
   GEMINI_MODEL=gemini-2.5-flash
   ```

4. **Set up database**
   ```bash
   cd apps/api
   pnpm prisma db push
   pnpm prisma generate
   ```

5. **Start development servers**
   ```bash
   # Terminal 1 - Backend
   cd apps/api
   pnpm dev

   # Terminal 2 - Frontend
   cd apps/web
   pnpm dev
   ```

6. **Access the application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:3002
   - API Documentation: http://localhost:3002/api/docs

## API Endpoints

### Authentication
- `POST /auth/register` - Register new user
- `POST /auth/login` - Login user
- `GET /auth/profile` - Get user profile

### Businesses
- `GET /businesses` - List user's businesses
- `POST /businesses` - Create new business
- `GET /businesses/:id` - Get business details
- `PUT /businesses/:id` - Update business
- `DELETE /businesses/:id` - Delete business

### Templates
- `GET /businesses/:id/templates` - List templates
- `POST /businesses/:id/templates` - Create template
- `GET /businesses/:id/templates/:templateId` - Get template
- `PUT /businesses/:id/templates/:templateId` - Update template
- `DELETE /businesses/:id/templates/:templateId` - Delete template

### Auto-Replies
- `GET /businesses/:id/auto-replies` - List auto-replies
- `POST /businesses/:id/auto-replies` - Create auto-reply
- `PUT /businesses/:id/auto-replies/:replyId` - Update auto-reply
- `DELETE /businesses/:id/auto-replies/:replyId` - Delete auto-reply

### FAQs
- `GET /businesses/:id/faqs` - List FAQs
- `POST /businesses/:id/faqs` - Create FAQ
- `PUT /businesses/:id/faqs/:faqId` - Update FAQ
- `DELETE /businesses/:id/faqs/:faqId` - Delete FAQ

### Segmentation
- `GET /businesses/:id/segmentation/tags` - List tags
- `POST /businesses/:id/segmentation/tags` - Create tag
- `DELETE /businesses/:id/segmentation/tags/:tagId` - Delete tag
- `GET /businesses/:id/segmentation/groups` - List groups
- `POST /businesses/:id/segmentation/groups` - Create group
- `DELETE /businesses/:id/segmentation/groups/:groupId` - Delete group

### Broadcasts
- `GET /businesses/:id/broadcasts` - List broadcasts
- `POST /businesses/:id/broadcasts` - Create broadcast
- `POST /businesses/:id/broadcasts/:broadcastId/send` - Send broadcast
- `DELETE /businesses/:id/broadcasts/:broadcastId` - Delete broadcast

### Media
- `GET /businesses/:id/media` - List media files
- `POST /businesses/:id/media/upload` - Upload media (multipart)
- `POST /businesses/:id/media` - Register media metadata
- `GET /businesses/:id/media/:mediaId` - Get media file
- `DELETE /businesses/:id/media/:mediaId` - Delete media
- `POST /businesses/:id/conversations/:conversationId/messages/send-media` - Send media via WhatsApp

### Interactive Messages
- `GET /businesses/:id/interactive` - List interactive messages
- `POST /businesses/:id/interactive` - Create interactive message
- `DELETE /businesses/:id/interactive/:messageId` - Delete interactive message
- `POST /businesses/:id/interactive/:messageId/send` - Send to a conversation

### WhatsApp Account
- `POST /businesses/:id/whatsapp/account` - Connect WhatsApp Business account
- `GET /businesses/:id/whatsapp/account` - Get account (credentials masked)
- `PUT /businesses/:id/whatsapp/account` - Update credentials
- `DELETE /businesses/:id/whatsapp/account` - Disconnect

### Analytics
- `GET /businesses/:id/analytics/overview` - Messages, conversations, response times, top contacts

### Internal Notes
- `GET /businesses/:id/conversations/:conversationId/notes` - List notes
- `POST /businesses/:id/conversations/:conversationId/notes` - Add note
- `DELETE /businesses/:id/conversations/:conversationId/notes/:noteId` - Delete own note

### Team Management
- `GET /businesses/:id/team/members` - List team members
- `GET /businesses/:id/team/invites` - List team invites
- `POST /businesses/:id/team/invites` - Create invite
- `PUT /businesses/:id/team/invites/:inviteId` - Update invite
- `DELETE /businesses/:id/team/invites/:inviteId` - Delete invite

### Data Requests (GDPR)
- `GET /businesses/:id/data-requests` - List data requests
- `POST /businesses/:id/data-requests` - Create data request
- `POST /businesses/:id/data-requests/:requestId/process` - Process data request

### AI Features
- `POST /ai/generate` - Generate AI response
- `POST /ai/sentiment` - Analyze message sentiment
- `POST /ai/translate` - Translate text
- `POST /ai/insights` - Generate business insights
- `POST /ai/conversation-sentiment` - Analyze recent inbound messages

### Webhooks
- `GET /webhooks/whatsapp` - Meta webhook verification
- `POST /webhooks/whatsapp` - Inbound messages/statuses (HMAC-verified)

## Database Schema

The application uses PostgreSQL with Prisma ORM. Key models include:

- **User** - User accounts
- **Business** - Business entities
- **BusinessMember** - User-business relationships with roles
- **Contact** - WhatsApp contacts
- **Conversation** - Chat conversations
- **Message** - Individual messages
- **MessageTemplate** - Reusable message templates
- **AutoReply** - Keyword-based auto-replies
- **FAQ** - Frequently asked questions
- **ContactTag** - Contact tags for segmentation
- **ContactGroup** - Contact groups
- **Broadcast** - Broadcast messages
- **MediaFile** - Uploaded media files
- **InteractiveMessage** - Interactive messages
- **RoutingRule** - Smart routing rules
- **TeamInvite** - Team member invitations
- **DataRequest** - GDPR data requests
- **InternalNote** - Internal conversation notes
- **AIConfiguration** - AI settings per business
- **WhatsAppAccount / WhatsAppPhoneNumber** - Per-business Meta credentials

## Testing

### Backend Tests
```bash
cd apps/api
npm test
```

### Frontend Tests
```bash
cd apps/web
npm test
```

## Deployment

### Backend (NestJS)
```bash
cd apps/api
pnpm build
pnpm start:prod
```

### Frontend (Next.js)
```bash
cd apps/web
pnpm build
pnpm start
```

### Docker

Per-service Dockerfiles are included (`apps/api/Dockerfile`, `apps/web/Dockerfile`).
The app uses a hosted Postgres (Neon) — no local database required.

```bash
# Build and run both services (reads .env at repo root)
docker compose --profile app up -d --build

# Optional: fully-local Postgres for development
docker compose --profile localdb up -d postgres
```

Required env vars are documented in `apps/api/.env.example` and `apps/web/.env.example`.

### Production checklist

1. Set `DATABASE_URL` to your Neon pooled connection string
2. Set a strong `JWT_SECRET` (≥32 chars)
3. Connect a WhatsApp Business account per business (dashboard → WhatsApp, or `POST /businesses/:id/whatsapp/account`)
4. Point the Meta webhook to `https://<api-domain>/webhooks/whatsapp` and subscribe to `messages`
5. Set `SMTP_*` vars for real invite emails (optional — logs only when unset)
6. Set `PUBLIC_API_URL` to the public API URL so WhatsApp media links resolve
7. Rotate any credentials that were committed to `.env` during development

## Authentication

The dashboard uses **httpOnly cookie sessions**: `access_token` (7d) and
`refresh_token` (30d, scoped to `/auth`) are set on login/register/refresh
and never exposed to JavaScript. The API still accepts `Authorization:
Bearer` tokens for non-browser clients, and Socket.IO connections
authenticate via the same cookie (or `auth.token` for API clients).

## Environment Variables

See `.env.example` for all required environment variables.

### Billing (optional)

Subscriptions support three payment providers — configure the ones you want
enabled; unconfigured providers return an error at checkout:

- `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET` — Stripe subscriptions
- `PAYSTACK_SECRET_KEY` — Paystack payment pages (NGN)
- `FLUTTERWAVE_SECRET_KEY` / `FLUTTERWAVE_WEBHOOK_HASH` — Flutterwave (NGN)

Webhook endpoints: `POST /billing/webhooks/{stripe|paystack|flutterwave}`.
All three providers now support **native recurring subscriptions**:
Stripe subscriptions, Paystack Plans+Subscriptions, and Flutterwave
Payment Plans (`payment_plan` on the initial charge; recurring charges
are matched back to the business via the stored customer id).
Plans (Free/Starter/Pro/Business) are seeded automatically on API boot and
contact limits are enforced per plan.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## License

MIT License

## Support

For support, email support@replypilot.com or visit our documentation.
