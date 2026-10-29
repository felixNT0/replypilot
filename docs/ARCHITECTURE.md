# ReplyPilot Architecture

## Overview

ReplyPilot is a modular monolith application designed for AI-powered customer communication through WhatsApp.

## Technology Stack

- **Frontend**: Next.js 15, React 19, TypeScript, Tailwind CSS
- **Backend**: NestJS, TypeScript, Socket.IO
- **Database**: PostgreSQL with Prisma ORM
- **AI**: Google Gemini (@google/genai)
- **Messaging**: Meta WhatsApp Business Cloud API
- **Package Manager**: pnpm workspaces

## Project Structure

```
replypilot/
├── apps/
│   ├── web/          # Next.js frontend application
│   └── api/          # NestJS backend API
│       └── prisma/   # Database schema and migrations
├── packages/
│   └── shared/       # Shared TypeScript types and utilities
├── docs/             # Documentation
├── scripts/          # Utility scripts
└── tests/            # E2E and integration tests
```

## Backend Modules

- **AuthModule**: Authentication and authorization
- **UsersModule**: User management
- **BusinessesModule**: Business profile management
- **BusinessMembersModule**: Team member management
- **WhatsAppModule**: WhatsApp API integration
- **WebhooksModule**: Incoming webhook handling
- **ContactsModule**: Customer contact management
- **ConversationsModule**: Conversation state and logic
- **MessagesModule**: Message persistence and delivery
- **AiModule**: AI provider integration and orchestration
- **KnowledgeModule**: Business knowledge and FAQs
- **HandoverModule**: Human takeover logic
- **NotificationsModule**: Real-time notifications
- **DashboardModule**: Dashboard statistics
- **AuditLogsModule**: Audit trail
- **HealthModule**: Health checks

## Database Schema

Key entities:

- User, Business, BusinessMember
- WhatsAppAccount, WhatsAppPhoneNumber
- Contact, Conversation, Message
- KnowledgeSource, FAQ, Product
- AiConfiguration, AuditLog

## Security

- Password hashing with bcrypt
- JWT-based authentication
- Role-based authorization (OWNER, ADMIN, AGENT)
- Tenant isolation by business
- Webhook signature verification
- Rate limiting
- CSRF protection
- Secure cookie handling

## Real-time Communication

- Socket.IO for live updates
- Authenticated WebSocket connections
- Authorized conversation rooms
- Database as authoritative source

## Future SaaS Expansion

The architecture supports:

- Multiple businesses per user
- Multiple WhatsApp numbers per business
- Meta Embedded Signup
- Subscription management
- Advanced AI features (RAG, multi-agent)
- Additional messaging channels

_Detailed documentation will be added as the project progresses._
