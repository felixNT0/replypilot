# Development Guide

## Prerequisites

- Node.js >= 20.0.0
- pnpm >= 9.0.0
- PostgreSQL (local or cloud instance)
- Git

## Getting Started

### 1. Clone and Install

```bash
cd replypilot
pnpm install
```

### 2. Configure Environment

Copy `.env.example` to `.env` and fill in the required values:

```bash
cp .env.example .env
```

Required environment variables:

**Database:**

- `DATABASE_URL` - PostgreSQL connection string

**API Configuration:**

- `PORT` - API server port (default: 3001)
- `NODE_ENV` - Environment (development/production)
- `FRONTEND_URL` - Frontend URL for CORS (default: http://localhost:3000)

**Authentication:**

- `JWT_SECRET` - Secret key for JWT token signing
- `JWT_EXPIRES_IN` - Token expiration time (default: 7d)

**WhatsApp:**

- `META_APP_SECRET` - Meta app secret for webhook signature verification
- `META_VERIFY_TOKEN` - Custom verify token for webhook challenge
- `WHATSAPP_ACCESS_TOKEN` - WhatsApp API access token
- `WHATSAPP_PHONE_NUMBER_ID` - WhatsApp phone number ID
- `WHATSAPP_BUSINESS_ACCOUNT_ID` - WhatsApp business account ID
- `WHATSAPP_API_VERSION` - WhatsApp API version (default: v20.0)
- `WHATSAPP_TEST_RECIPIENT` - Test phone number for testing

**Gemini AI:**

- `GEMINI_API_KEY` - Google Gemini API key
- `GEMINI_MODEL` - Gemini model name (default: gemini-1.5-flash)

**Rate Limiting:**

- `THROTTLE_TTL` - Time window in seconds (default: 60)
- `THROTTLE_LIMIT` - Max requests per window (default: 10)

### 3. Setup Database

**Option A: Using Docker Compose (Recommended for local development)**

```bash
docker-compose up -d postgres
```

**Option B: Using existing PostgreSQL instance**

Ensure PostgreSQL is running and set your `DATABASE_URL` in `.env`.

Then run migrations:

```bash
cd apps/api
pnpm prisma:migrate
```

Generate Prisma client:

```bash
pnpm prisma:generate
```

Optional: Seed database with test data:

```bash
pnpm prisma:seed
```

### 4. Run Development Servers

Backend (API):

```bash
pnpm dev:api
```

Frontend (Web):

```bash
pnpm dev:web
```

Or run both:

```bash
pnpm dev
```

## Architecture Overview

### Backend (NestJS)

The backend is organized into modules:

- **AuthModule** - Authentication and JWT handling
- **UsersModule** - User management
- **BusinessesModule** - Business profile management
- **ContactsModule** - Customer contact management
- **ConversationsModule** - Conversation management with human takeover
- **MessagesModule** - Message handling and WhatsApp integration
- **WhatsAppModule** - WhatsApp webhook and API integration
- **AiModule** - Gemini AI integration
- **WebsocketsModule** - Real-time updates via Socket.IO
- **HealthModule** - Health check endpoint

Each module follows NestJS conventions:

- `*.module.ts` - Module definition
- `*.service.ts` - Business logic
- `*.controller.ts` - HTTP endpoints
- `dto/*.ts` - Data transfer objects with validation

### Frontend (Next.js)

The frontend uses Next.js App Router:

- `app/` - Page routes
- `components/` - Reusable React components
- `context/` - React context providers (auth, etc.)
- `lib/` - Utilities and API client
- `hooks/` - Custom React hooks

## Adding New Features

### Backend: Adding a New Module

1. Create module directory: `apps/api/src/modules/your-module/`
2. Create files:
   - `your-module.module.ts`
   - `your-module.service.ts`
   - `your-module.controller.ts`
   - `dto/` directory for DTOs
3. Import in `app.module.ts`
4. Add Prisma models to `schema.prisma` if needed
5. Run migrations: `pnpm prisma:migrate`

### Frontend: Adding a New Page

1. Create page file: `apps/web/src/app/your-page/page.tsx`
2. Add UI components as needed
3. Update navigation if required
4. Test locally

## Database Schema

The database schema is defined in `apps/api/prisma/schema.prisma`.

Key entities:

- `User` - Application users
- `Business` - Business profiles
- `BusinessMember` - User-business relationships with roles
- `Contact` - Customer contacts
- `Conversation` - Customer conversations
- `Message` - Individual messages
- `WhatsAppAccount` - WhatsApp integration
- `AiConfiguration` - AI settings per business
- `FAQ` - Frequently asked questions
- `Product` - Business products/services

To modify the schema:

1. Edit `schema.prisma`
2. Run `pnpm prisma:migrate` to create migration
3. Run `pnpm prisma:generate` to update Prisma client

## Running Tests

Unit tests:

```bash
pnpm test
```

E2E tests:

```bash
pnpm test:e2e
```

Test with coverage:

```bash
pnpm test:cov
```

## Linting and Formatting

Lint:

```bash
pnpm lint
```

Format:

```bash
pnpm format
```

## Database Management

View database with Prisma Studio:

```bash
pnpm prisma:studio
```

Reset database (WARNING: deletes all data):

```bash
cd apps/api
pnpm prisma migrate reset
```

Create a new migration:

```bash
cd apps/api
pnpm prisma migrate dev --name your_migration_name
```

## Debugging

### Backend Debugging

Run backend in debug mode:

```bash
pnpm start:debug
```

Attach your debugger to port 9229.

### Frontend Debugging

Next.js provides built-in debugging. Use browser DevTools for frontend debugging.

## Common Issues

### Database Connection Issues

If you see database connection errors:

1. Check PostgreSQL is running
2. Verify `DATABASE_URL` in `.env`
3. Ensure database exists: `createdb replypilot`
4. Run migrations: `pnpm prisma:migrate`

### Build Errors

If you encounter build errors:

1. Clean build artifacts: `pnpm clean`
2. Reinstall dependencies: `rm -rf node_modules && pnpm install`
3. Check Node.js version: `node --version` (should be >= 20.0.0)

### WhatsApp Webhook Issues

If webhook verification fails:

1. Check `META_VERIFY_TOKEN` matches Meta app settings
2. Ensure webhook URL is publicly accessible (use ngrok for local testing)
3. Verify `META_APP_SECRET` is correct

### Gemini API Issues

If AI responses fail:

1. Verify `GEMINI_API_KEY` is valid
2. Check your Gemini API quota
3. Ensure the model name is correct

## Project Scripts

- `pnpm dev` - Start both frontend and backend
- `pnpm dev:web` - Start only frontend
- `pnpm dev:api` - Start only backend
- `pnpm build` - Build all packages
- `pnpm build:web` - Build frontend only
- `pnpm build:api` - Build backend only
- `pnpm lint` - Lint all packages
- `pnpm format` - Format all code
- `pnpm test` - Run all tests
- `pnpm test:e2e` - Run E2E tests
- `pnpm prisma:migrate` - Run database migrations
- `pnpm prisma:generate` - Generate Prisma client
- `pnpm prisma:studio` - Open Prisma Studio
- `pnpm prisma:seed` - Seed database with test data
- `pnpm clean` - Clean build artifacts and node_modules

## Code Style

- Use TypeScript strict mode
- Follow NestJS conventions for backend
- Follow React/Next.js conventions for frontend
- Use meaningful variable and function names
- Add comments for complex logic
- Keep functions small and focused

## Contributing

1. Create a feature branch from `main`
2. Make your changes
3. Run tests and linting
4. Commit with clear messages
5. Push and create a pull request

## Further Reading

- [NestJS Documentation](https://docs.nestjs.com/)
- [Next.js Documentation](https://nextjs.org/docs)
- [Prisma Documentation](https://www.prisma.io/docs)
- [WhatsApp Business API](https://developers.facebook.com/docs/whatsapp/cloud-api)
- [Google Gemini API](https://ai.google.dev/docs)
