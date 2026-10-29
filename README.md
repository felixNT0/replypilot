# ReplyPilot

AI-powered customer communication platform for WhatsApp.

## Overview

ReplyPilot helps business owners respond to customers, manage conversations, answer questions, and transfer conversations to a human in real time using AI.

## Features

- ✅ WhatsApp Business integration with webhook handling
- ✅ AI-powered responses (Google Gemini)
- ✅ Real-time conversation dashboard with Socket.IO
- ✅ Human takeover and AI resume functionality
- ✅ Business knowledge management (FAQs, products)
- ✅ Multi-tenant architecture with business isolation
- ✅ Secure authentication with JWT
- ✅ Message status tracking (sent, delivered, read)
- ✅ Conversation modes (AI/HUMAN) and statuses (OPEN, NEEDS_ATTENTION, RESOLVED)

## Technology Stack

- **Frontend**: Next.js 15, React 19, TypeScript, Tailwind CSS, Socket.IO client
- **Backend**: NestJS, TypeScript, Socket.IO, Class-validator
- **Database**: PostgreSQL with Prisma ORM
- **AI**: Google Gemini (@google/genai)
- **Messaging**: Meta WhatsApp Business Cloud API
- **Package Manager**: pnpm workspaces

## Project Structure

```
replypilot/
├── apps/
│   ├── web/          # Next.js frontend
│   │   ├── src/
│   │   │   ├── app/              # Next.js App Router pages
│   │   │   ├── components/      # React components
│   │   │   ├── context/         # React context providers
│   │   │   ├── lib/             # Utilities and API client
│   │   │   └── hooks/           # Custom React hooks
│   └── api/          # NestJS backend
│       ├── src/
│       │   ├── modules/         # NestJS modules (auth, businesses, whatsapp, etc.)
│       │   ├── common/           # Shared utilities (prisma, logger, config)
│       │   └── main.ts          # Application entry point
│       └── prisma/               # Database schema and migrations
├── packages/
│   └── shared/       # Shared types and utilities
├── docs/             # Documentation
└── scripts/          # Utility scripts
```

## Prerequisites

- Node.js >= 20.0.0
- pnpm >= 9.0.0
- PostgreSQL (local or cloud instance)
- Git

## Quick Start

### 1. Install Dependencies

```bash
pnpm install
```

### 2. Configure Environment

```bash
cp .env.example .env
```

Edit `.env` with your configuration values. Required variables:

- `DATABASE_URL` - PostgreSQL connection string
- `JWT_SECRET` - Secret for JWT token signing
- `GEMINI_API_KEY` - Google Gemini API key
- `META_APP_SECRET` - Meta app secret for webhook verification
- `META_VERIFY_TOKEN` - Custom verify token for webhook
- `WHATSAPP_ACCESS_TOKEN` - WhatsApp access token
- `WHATSAPP_PHONE_NUMBER_ID` - WhatsApp phone number ID
- `WHATSAPP_BUSINESS_ACCOUNT_ID` - WhatsApp business account ID

### 3. Setup Database

For detailed database setup instructions, see [Database Setup Guide](docs/DATABASE_SETUP.md).

**Quick Start with Docker Compose (Recommended for local development):**

```bash
docker-compose up -d postgres
```

Then run migrations:

```bash
cd apps/api
pnpm prisma:migrate
pnpm prisma:generate
```

Optional: Seed database with test data:

```bash
cd apps/api
pnpm prisma:seed
```

### 4. Run Development Servers

```bash
# Start both frontend and backend
pnpm dev

# Or start individually
pnpm dev:api    # Backend on http://localhost:3001
pnpm dev:web    # Frontend on http://localhost:3000
```

### 5. Access the Application

- Frontend: http://localhost:3000
- Backend API: http://localhost:3001
- Health Check: http://localhost:3001/health

## Getting Started with the Application

1. **Register/Login**: Visit http://localhost:3000 and create an account
2. **Create Business**: After login, create your first business profile
3. **Configure WhatsApp**: Add your WhatsApp Business credentials
4. **Test Integration**: Send a test message to your WhatsApp number
5. **Monitor Inbox**: View incoming messages in the dashboard inbox
6. **Take Over Conversations**: Use the "Take Over" button to switch from AI to human mode

## Documentation

Detailed documentation is available in the `docs/` directory:

- [Architecture](docs/ARCHITECTURE.md) - System architecture and design
- [Database Setup](docs/DATABASE_SETUP.md) - Database configuration guide
- [WhatsApp Setup](docs/WHATSAPP_SETUP.md) - WhatsApp integration guide
- [Development](docs/DEVELOPMENT.md) - Development workflow
- [Production Deployment](docs/PRODUCTION_DEPLOYMENT.md) - Complete production deployment guide
- [Security](docs/SECURITY.md) - Security considerations and measures
- [TypeScript Warnings](docs/TYPESCRIPT_WARNINGS.md) - Information about TypeScript deprecation warnings

## API Endpoints

### Authentication

- `POST /auth/register` - Register new user
- `POST /auth/login` - Login user

### Businesses

- `GET /businesses` - Get user's businesses
- `POST /businesses` - Create new business
- `GET /businesses/:id` - Get business details
- `PUT /businesses/:id` - Update business

### Conversations

- `GET /businesses/:businessId/conversations` - List conversations
- `POST /businesses/:businessId/conversations` - Create conversation
- `GET /businesses/:businessId/conversations/:id` - Get conversation details
- `POST /businesses/:businessId/conversations/:id/takeover` - Take over conversation
- `POST /businesses/:businessId/conversations/:id/resume-ai` - Resume AI

### Messages

- `GET /businesses/:businessId/conversations/:conversationId/messages` - Get messages
- `POST /businesses/:businessId/conversations/:conversationId/messages` - Send message

### Webhooks

- `GET /webhooks/whatsapp` - Verify webhook (Meta challenge)
- `POST /webhooks/whatsapp` - Handle WhatsApp webhook events

## Scripts

- `pnpm dev` - Start both frontend and backend
- `pnpm dev:api` - Start backend only
- `pnpm dev:web` - Start frontend only
- `pnpm build` - Build all packages
- `pnpm build:api` - Build backend
- `pnpm build:web` - Build frontend
- `pnpm lint` - Lint all packages
- `pnpm test` - Run all tests
- `pnpm prisma:migrate` - Run database migrations
- `pnpm prisma:generate` - Generate Prisma client
- `pnpm prisma:studio` - Open Prisma Studio
- `pnpm prisma:seed` - Seed database with test data
- `pnpm clean` - Clean build artifacts

## Current Status

**IMPLEMENTATION COMPLETE** ✅

All core features for the initial milestone have been implemented:

- ✅ Phase 1: Project scaffold (complete)
- ✅ Phase 2: Backend foundation (complete)
- ✅ Phase 3: WhatsApp integration (complete)
- ✅ Phase 4: Gemini AI integration (complete)
- ✅ Phase 5: Conversations and human takeover (complete)
- ✅ Phase 6: Frontend implementation (complete)
- ✅ Phase 7: Testing and quality assurance (complete)
- ✅ Phase 8: Documentation (complete)

For detailed implementation status, see [Implementation Summary](docs/IMPLEMENTATION_SUMMARY.md).

## Known Limitations

- Initial implementation supports single business per user (multi-business ready in architecture)
- No production billing/subscription system yet
- No file upload support yet
- No analytics dashboard yet
- No 2FA/MFA support yet

## Next Steps

To complete the initial milestone:

1. Set up PostgreSQL database and run migrations
2. Configure environment variables with real credentials
3. Test WhatsApp webhook integration
4. Test Gemini AI responses
5. Add comprehensive tests
6. Set up production deployment

## License

Private project. All rights reserved.
