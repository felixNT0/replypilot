# Production Deployment Guide

This guide covers deploying ReplyPilot to production environments.

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Infrastructure Setup](#infrastructure-setup)
3. [Database Setup](#database-setup)
4. [Environment Configuration](#environment-configuration)
5. [Building for Production](#building-for-production)
6. [Deployment Options](#deployment-options)
7. [Post-Deployment Checklist](#post-deployment-checklist)
8. [Monitoring and Maintenance](#monitoring-and-maintenance)
9. [Troubleshooting](#troubleshooting)

## Prerequisites

Before deploying to production, ensure you have:

- Node.js >= 20.0.0
- pnpm >= 9.0.0
- PostgreSQL database (managed or self-hosted)
- Domain names for frontend and backend
- SSL certificates (HTTPS required)
- Meta for Developers account (for WhatsApp)
- Google Cloud account (for Gemini AI)

## Infrastructure Setup

### Recommended Architecture

```
┌─────────────────┐
│   CDN/Proxy     │ (Cloudflare, CloudFront, or Nginx)
│   (HTTPS/WSS)   │
└────────┬────────┘
         │
    ┌────┴────┐
    │         │
┌───▼───┐ ┌──▼────┐
│ Front │ │  API  │
│  End  │ │ Server│
│(Next.js)│ (NestJS)│
└───┬───┘ └──┬────┘
    │         │
    └────┬────┘
         │
    ┌────▼────┐
    │Database │
    │(PostgreSQL)│
    └─────────┘
```

### Hosting Options

#### Frontend (Next.js)

**Recommended:**
- Vercel (best for Next.js)
- Netlify
- AWS Amplify
- DigitalOcean App Platform

#### Backend (NestJS)

**Recommended:**
- Railway
- Render
- Fly.io
- AWS ECS or App Runner
- DigitalOcean App Platform
- Heroku

#### Database

**Recommended:**
- Supabase (PostgreSQL + tools)
- Neon (Serverless PostgreSQL)
- AWS RDS
- Google Cloud SQL
- DigitalOcean Managed Database

## Database Setup

### Option 1: Supabase (Recommended)

1. Create a Supabase project at https://supabase.com
2. Get your connection string from Project Settings > Database
3. Ensure SSL is enabled (sslmode=require)
4. Run migrations:
   ```bash
   cd apps/api
   pnpm prisma:migrate
   pnpm prisma:generate
   ```

### Option 2: AWS RDS

1. Create an RDS PostgreSQL instance
2. Configure security groups to allow API server access
3. Get connection string with SSL enabled
4. Run migrations

### Option 3: Self-Hosted PostgreSQL

1. Install PostgreSQL on your server
2. Configure SSL/TLS
3. Set up automated backups
4. Run migrations

## Environment Configuration

### 1. Generate Secrets

Run the secrets generator script:
```bash
pnpm secrets:generate
```

This will generate secure secrets for:
- JWT_SECRET
- META_VERIFY_TOKEN
- Database password (if needed)

### 2. Configure Production Environment

Copy the production template:
```bash
cp .env.production.example .env.production
```

Fill in all required values:

#### Required Variables

```bash
# Database
DATABASE_URL="postgresql://user:password@host:5432/replypilot?schema=public&sslmode=require"

# API
NODE_ENV=production
PORT=3001
FRONTEND_URL=https://your-frontend-domain.com

# Authentication
JWT_SECRET=your-generated-secret-min-32-chars
JWT_EXPIRES_IN=7d

# WhatsApp (from Meta for Developers)
META_APP_SECRET=your-meta-app-secret
META_VERIFY_TOKEN=your-generated-verify-token
WHATSAPP_ACCESS_TOKEN=your-whatsapp-access-token
WHATSAPP_PHONE_NUMBER_ID=your-phone-number-id
WHATSAPP_BUSINESS_ACCOUNT_ID=your-business-account-id
WHATSAPP_API_VERSION=v20.0

# Gemini AI (from Google Cloud)
GEMINI_API_KEY=your-gemini-api-key
GEMINI_MODEL=gemini-1.5-flash

# Rate Limiting
THROTTLE_TTL=60000
THROTTLE_LIMIT=10

# CORS
CORS_ORIGIN=https://your-frontend-domain.com

# Logging
LOG_LEVEL=error
LOG_QUERIES=false
LOG_DIR=./logs
```

#### Frontend Environment (Next.js)

```bash
NEXT_PUBLIC_API_URL=https://your-api-domain.com
```

### 3. Secure Your Secrets

**Critical Security Requirements:**

- ✅ Use different secrets for development and production
- ✅ Store secrets in your hosting platform's secret management:
  - Vercel: Environment Variables
  - Railway: Variables
  - AWS: AWS Secrets Manager or Parameter Store
  - Google Cloud: Secret Manager
- ✅ Never commit .env.production to git
- ✅ Rotate secrets regularly (quarterly)
- ✅ Use strong, random secrets (minimum 32 characters)

## Building for Production

### Frontend Build

```bash
cd apps/web
pnpm build
```

This creates an optimized production build in the `.next` directory.

### Backend Build

```bash
cd apps/api
pnpm build
```

This creates the production build in the `dist` directory.

## Deployment Options

### Option 1: Vercel + Railway (Recommended)

#### Frontend on Vercel

1. Install Vercel CLI:
   ```bash
   npm i -g vercel
   ```

2. Deploy:
   ```bash
   cd apps/web
   vercel
   ```

3. Configure environment variables in Vercel dashboard:
   - `NEXT_PUBLIC_API_URL` = Your Railway backend URL

#### Backend on Railway

1. Install Railway CLI:
   ```bash
   npm i -g @railway/cli
   ```

2. Login and initialize:
   ```bash
   railway login
   railway init
   ```

3. Add PostgreSQL:
   ```bash
   railway add postgresql
   ```

4. Configure environment variables in Railway dashboard:
   - Copy all variables from .env.production
   - Set `DATABASE_URL` from Railway's PostgreSQL

5. Deploy:
   ```bash
   railway up
   ```

### Option 2: Render

#### Frontend on Render

1. Create a new Web Service in Render
2. Connect your GitHub repository
3. Set build command: `cd apps/web && pnpm build`
4. Set start command: `cd apps/web && pnpm start`
5. Configure environment variables

#### Backend on Render

1. Create a new Web Service in Render
2. Connect your GitHub repository
3. Set build command: `cd apps/api && pnpm build`
4. Set start command: `cd apps/api && pnpm start:prod`
5. Add PostgreSQL database
6. Configure environment variables

### Option 3: Docker Deployment

1. Build Docker images:
   ```bash
   docker build -t replypilot-web ./apps/web
   docker build -t replypilot-api ./apps/api
   ```

2. Push to container registry:
   ```bash
   docker push your-registry/replypilot-web
   docker push your-registry/replypilot-api
   ```

3. Deploy with Docker Compose or Kubernetes

### Option 4: AWS Deployment

See detailed AWS deployment guide in future documentation.

## Post-Deployment Checklist

### Security Checklist

- [ ] HTTPS enabled with valid SSL certificate
- [ ] Frontend URL configured in CORS
- [ ] JWT_SECRET is strong (32+ characters)
- [ ] Database uses SSL (sslmode=require)
- [ ] Rate limiting enabled
- [ ] Webhook endpoint is publicly accessible
- [ ] Security headers configured
- [ ] No secrets in code or git history
- [ ] Environment variables not logged
- [ ] Database backups automated

### WhatsApp Setup

1. **Configure Webhook URL:**
   - Go to Meta for Developers > Your App > WhatsApp
   - Webhook URL: `https://your-api-domain.com/webhooks/whatsapp`
   - Verify Token: Use your META_VERIFY_TOKEN
   - Click "Verify and Save"

2. **Subscribe to Webhook Events:**
   - Subscribe to: `messages` and `message_status`
   - Subscribe to: `phone_number_status_updates`

3. **Test the Integration:**
   - Send a test message to your WhatsApp number
   - Verify it appears in the database
   - Verify webhook logs show successful processing

### Gemini AI Setup

1. **Test API Key:**
   ```bash
   curl -H "Content-Type: application/json" \
     -d '{"contents":[{"parts":[{"text":"Hello"}]}]}' \
     "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=YOUR_API_KEY"
   ```

2. **Configure Model:**
   - Use `gemini-1.5-flash` for faster responses
   - Use `gemini-1.5-pro` for higher quality (slower)

### Database Verification

1. **Check Connection:**
   ```bash
   cd apps/api
   pnpm prisma:studio
   ```

2. **Verify Tables:**
   - User
   - Business
   - BusinessMember
   - Contact
   - Conversation
   - Message
   - etc.

3. **Test Seed Data (optional):**
   ```bash
   pnpm prisma:seed
   ```

### Functionality Testing

1. **Test Registration:**
   - Visit frontend
   - Create a new account
   - Verify JWT token is issued

2. **Test Business Creation:**
   - Create a business profile
   - Verify it's saved in database

3. **Test WhatsApp Webhook:**
   - Send message to WhatsApp number
   - Verify message appears in database
   - Verify AI response is generated

4. **Test Real-time Updates:**
   - Open inbox in browser
   - Send WhatsApp message
   - Verify it appears in real-time

## Monitoring and Maintenance

### Logging

Production logs are configured to:
- Log errors to `./logs/error.log`
- Log all activity to `./logs/combined.log`
- Use JSON format for structured logging
- Set `LOG_LEVEL=error` to reduce noise

### Monitoring Setup

**Recommended Tools:**

1. **Application Monitoring:**
   - Sentry (error tracking)
   - Datadog (metrics and logs)
   - New Relic (APM)

2. **Database Monitoring:**
   - Supabase Dashboard (if using Supabase)
   - AWS CloudWatch (if using RDS)
   - pgHero (self-hosted)

3. **Uptime Monitoring:**
   - UptimeRobot
   - Pingdom
   - StatusCake

### Automated Backups

Run backups regularly:
```bash
pnpm db:backup
```

Set up cron job or scheduled task:
```bash
# Daily backup at 2 AM
0 2 * * * cd /path/to/replypilot && pnpm db:backup
```

### Dependency Updates

Run security audit regularly:
```bash
pnpm security:audit
```

Update dependencies monthly:
```bash
pnpm update
pnpm install
```

## Troubleshooting

### Common Issues

#### 1. Webhook Verification Fails

**Problem:** Meta webhook verification returns 403

**Solutions:**
- Verify META_VERIFY_TOKEN matches in .env.production
- Check webhook URL is publicly accessible
- Verify META_APP_SECRET is correct
- Check server logs for verification attempts

#### 2. Database Connection Failed

**Problem:** Application can't connect to database

**Solutions:**
- Verify DATABASE_URL is correct
- Check SSL is enabled (sslmode=require)
- Verify database allows connections from your server IP
- Check database is running
- Review database connection logs

#### 3. AI Responses Not Generated

**Problem:** Gemini AI not responding

**Solutions:**
- Verify GEMINI_API_KEY is valid
- Check GEMINI_MODEL is available
- Verify API key has sufficient quota
- Check network connectivity to Google API
- Review AI module logs

#### 4. WebSocket Connection Failed

**Problem:** Real-time updates not working

**Solutions:**
- Verify WSS is enabled (WebSocket Secure)
- Check CORS allows frontend domain
- Verify JWT token is valid
- Check server logs for WebSocket errors
- Test WebSocket connection with browser dev tools

#### 5. Rate Limiting Too Aggressive

**Problem:** Legitimate users being rate limited

**Solutions:**
- Increase THROTTLE_LIMIT in environment
- Increase THROTTLE_TTL in environment
- Review rate limiting logs
- Consider per-user rate limiting (future enhancement)

### Getting Help

If you encounter issues:

1. Check logs: `./logs/error.log` and `./logs/combined.log`
2. Review this troubleshooting section
3. Check GitHub Issues
4. Review documentation in `/docs` directory
5. Contact support (if available)

## Performance Optimization

### Database Optimization

1. **Add indexes** for frequently queried fields
2. **Enable connection pooling** (Prisma supports this)
3. **Use read replicas** for high-traffic deployments
4. **Optimize N+1 queries** with Prisma includes

### API Optimization

1. **Enable response compression** (gzip/brotli)
2. **Implement caching** for frequently accessed data
3. **Use CDN** for static assets
4. **Optimize bundle size** for frontend

### Cost Optimization

1. **Right-size database** based on actual usage
2. **Use serverless** for variable workloads
3. **Implement caching** to reduce database calls
4. **Monitor and scale** based on metrics

## Scaling Considerations

### Horizontal Scaling

When scaling horizontally:

1. **Use a load balancer** (nginx, AWS ALB, Cloudflare)
2. **Deploy multiple API instances**
3. **Use sticky sessions** if needed (JWT is stateless, so not required)
4. **Share database** across instances
5. **Use Redis** for WebSocket session sharing (future enhancement)

### Vertical Scaling

When scaling vertically:

1. **Increase server resources** (CPU, RAM)
2. **Optimize database configuration**
3. **Increase connection pool size**
4. **Monitor resource usage**

## Security Best Practices in Production

1. **Regular Updates:** Keep dependencies updated monthly
2. **Secret Rotation:** Rotate secrets quarterly
3. **Security Audits:** Run `pnpm security:audit` weekly
4. **Access Control:** Use least-privilege access
5. **Monitoring:** Set up alerts for suspicious activity
6. **Backups:** Test restore procedures monthly
7. **Penetration Testing:** Conduct annually
8. **Incident Response:** Have a documented response plan

## Conclusion

ReplyPilot is now production-ready with comprehensive security, monitoring, and backup capabilities. Follow this guide to deploy successfully and maintain a reliable, secure service.

For additional information, see:
- [Architecture Documentation](ARCHITECTURE.md)
- [Security Documentation](SECURITY.md)
- [Development Guide](DEVELOPMENT.md)
- [WhatsApp Setup Guide](WHATSAPP_SETUP.md)
