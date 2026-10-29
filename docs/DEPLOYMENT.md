# Deployment Guide

*This guide will be populated as the project matures.*

## Overview

ReplyPilot is designed for deployment to cloud infrastructure.

## Deployment Architecture

- **Frontend**: Next.js hosting (Vercel, Netlify, or similar)
- **Backend**: Node.js hosting (Railway, Render, Fly.io, or similar)
- **Database**: Managed PostgreSQL (Supabase, Neon, RDS, or similar)
- **Redis**: Optional for session storage and caching

## Prerequisites

- Production environment variables configured
- Database migrations applied
- SSL certificates (HTTPS required for webhooks)
- Webhook endpoint publicly accessible

## Environment Variables

See `.env.example` for required production variables.

**Critical for production:**
- `DATABASE_URL` - PostgreSQL connection string
- `JWT_SECRET` - Strong random secret
- `META_APP_SECRET` - Meta app secret
- `WHATSAPP_ACCESS_TOKEN` - WhatsApp access token
- `GEMINI_API_KEY` - Google Gemini API key

## Deployment Steps

1. **Build applications**
   ```bash
   pnpm build
   ```

2. **Run database migrations**
   ```bash
   pnpm prisma:migrate deploy
   ```

3. **Deploy backend**
   - Upload `apps/api/dist` to hosting provider
   - Set environment variables
   - Start with `node dist/main`

4. **Deploy frontend**
   - Upload `apps/web/.next` to hosting provider
   - Set `NEXT_PUBLIC_API_URL` to production API URL

5. **Configure webhook**
   - Set webhook URL in Meta developer console
   - Verify webhook signature
   - Test webhook events

## Health Checks

- `/health` endpoint for API monitoring
- Database connectivity checks
- External API availability checks

## Backup Strategy

- Regular database backups
- Audit log retention
- Message history retention policy

*Detailed deployment instructions will be added in Phase 8.*
