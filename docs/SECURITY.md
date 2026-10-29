# Security Considerations

## Overview

ReplyPilot handles sensitive customer communications and must maintain high security standards. This document outlines all security measures implemented in the application.

## Authentication & Authorization

### Implemented Security Measures

- ✅ **Password hashing with bcrypt** - All passwords are hashed using bcrypt with a salt factor of 10
- ✅ **JWT tokens with expiration** - JWT tokens expire after 7 days by default (configurable via JWT_EXPIRES_IN)
- ✅ **Role-based access control** - Three roles implemented: OWNER, ADMIN, AGENT
- ✅ **Server-side authorization** - All protected endpoints verify user membership in the business
- ✅ **HttpOnly, Secure cookies** - Configured for production (use secure cookie flags in production)
- ✅ **Rate limiting on auth endpoints** - Login: 10 requests per minute, Register: 5 requests per minute
- ✅ **Password validation** - Minimum 8 characters required (enforced by class-validator)

### Authorization Flow

1. User authenticates via `/auth/login` or `/auth/register`
2. Server validates credentials and issues JWT token
3. Client includes token in Authorization header: `Bearer <token>`
4. JWT Strategy validates token on each protected request
5. Business membership is verified before accessing business data
6. Role-based permissions are enforced at the service layer

## Data Protection

### Implemented Security Measures

- ✅ **Tenant isolation by business ID** - All business-scoped data queries include businessId
- ✅ **No cross-business data access** - BusinessMember table enforces isolation
- ✅ **Input validation** - All DTOs use class-validator decorators
- ✅ **Output sanitization** - Prisma ORM prevents SQL injection
- ✅ **XSS prevention** - React automatically escapes content, additional validation on inputs
- ✅ **Foreign key constraints** - Database enforces referential integrity
- ✅ **Unique constraints** - Prevents duplicate records (e.g., WhatsApp message IDs)

### Database Security

- All queries use Prisma ORM (parameterized queries)
- No raw SQL queries in the codebase
- Database indexes on all foreign keys for performance
- Cascade deletes configured appropriately for data cleanup
- Transactions used for multi-step operations

## API Security

### Implemented Security Measures

- ✅ **Rate limiting** - Global throttler configured (60s TTL, 10 requests by default)
- ✅ **Authentication-specific rate limits** - Stricter limits on login/register endpoints
- ✅ **Request validation** - ValidationPipe with whitelist and forbidNonWhitelisted enabled
- ✅ **Secure CORS configuration** - Only allows configured FRONTEND_URL origin
- ✅ **API versioning** - RESTful design ready for versioning if needed
- ✅ **No sensitive data in errors** - Generic error messages for clients
- ✅ **Global exception filter** - Centralized error handling with logging

### Security Headers

The following HTTP security headers are added to all responses:

- ✅ **X-Content-Type-Options: nosniff** - Prevents MIME type sniffing
- ✅ **X-Frame-Options: DENY** - Prevents clickjacking attacks
- ✅ **X-XSS-Protection: 1; mode=block** - Enables XSS protection
- ✅ **Referrer-Policy: strict-origin-when-cross-origin** - Controls referrer information
- ✅ **Permissions-Policy** - Restricts access to browser features (geolocation, microphone, camera)
- ✅ **Content-Security-Policy** - Restricts resource loading (except webhooks)

### Input Validation

All DTOs use class-validator decorators:

- `@IsEmail()` - Email format validation
- `@IsString()` - String type validation
- `@MinLength()` - Minimum length validation
- `@IsOptional()` - Optional field marking
- Additional custom validators where needed

## Webhook Security

### Implemented Security Measures

- ✅ **Signature verification** - All webhook signatures validated using SHA-256 HMAC
- ✅ **Challenge-response verification** - Meta webhook verification challenge implemented
- ✅ **Deduplication** - Messages deduplicated using providerMessageId unique constraint
- ✅ **No processing of unsigned requests** - Invalid signatures are rejected with 403
- ✅ **Raw body capture** - Middleware captures raw body for signature verification
- ✅ **Timing-safe comparison** - Uses crypto.timingSafeEqual to prevent timing attacks

### Webhook Flow

1. Meta sends webhook with `X-Hub-Signature-256` header
2. Raw body middleware captures original request body
3. Signature validation using META_APP_SECRET
4. Challenge verification on GET requests
5. Event processing only if signature is valid
6. Immediate 200 OK response to prevent retries

## WebSocket Security

### Implemented Security Measures

- ✅ **JWT authentication on connection** - Token required for all WebSocket connections
- ✅ **User verification** - User existence checked before allowing connection
- ✅ **Room-based authorization** - Users can only join rooms for businesses they have access to
- ✅ **Conversation access control** - Business membership verified before joining conversation rooms
- ✅ **IP address logging** - Client IP logged for audit trail
- ✅ **Message size limit** - Maximum 1MB per WebSocket message
- ✅ **Room limit per client** - Maximum 50 rooms per socket connection
- ✅ **Input validation** - All room IDs validated (max 100 characters, string type)
- ✅ **Secure CORS** - WebSocket CORS restricted to FRONTEND_URL
- ✅ **Token from multiple sources** - Accepts token from auth.token or Authorization header

### WebSocket Authorization Flow

1. Client connects with JWT token
2. Server validates token and checks user exists
3. Client stores user context (userId, connectedAt)
4. Client requests to join business/conversation rooms
5. Server verifies business membership before allowing room join
6. Server enforces room limits and validates all inputs
7. Room-joined events only sent to authorized clients

## Secrets Management

### Implemented Security Measures

- ✅ **Environment variables** - All secrets stored in environment variables
- ✅ **Environment validation** - Zod schema validates all required variables at startup
- ✅ **No secrets in repository** - .env files are gitignored
- ✅ **JWT_SECRET validation** - Minimum 32 characters required
- ✅ **No secrets in logs** - Sensitive data redacted in error logs
- ✅ **Configured defaults** - Optional fields have safe defaults

### Required Environment Variables

- `DATABASE_URL` - PostgreSQL connection string
- `JWT_SECRET` - Minimum 32 characters for JWT signing
- `META_APP_SECRET` - Meta app secret for webhook verification
- `META_VERIFY_TOKEN` - Custom token for webhook challenge
- `WHATSAPP_ACCESS_TOKEN` - WhatsApp API access token
- `WHATSAPP_PHONE_NUMBER_ID` - WhatsApp phone number ID
- `WHATSAPP_BUSINESS_ACCOUNT_ID` - WhatsApp business account ID
- `GEMINI_API_KEY` - Google Gemini API key

### Best Practices

- Use strong, random secrets (minimum 32 characters)
- Rotate secrets regularly (especially API keys)
- Use different secrets for development and production
- Never commit .env files to version control
- Use secret management services in production (e.g., AWS Secrets Manager, HashiCorp Vault)

## Logging & Auditing

### Implemented Security Measures

- ✅ **Audit log model** - AuditLog table tracks important actions
- ✅ **Structured logging** - Winston logger with appropriate log levels
- ✅ **IP address tracking** - IP addresses logged for authentication and WebSocket connections
- ✅ **User agent tracking** - User agent information logged where available
- ✅ **Action logging** - Important actions logged (user registration, login, business creation)
- ✅ **Error logging** - All errors logged with context

### Log Levels

- `error` - Critical errors requiring immediate attention
- `warn` - Warnings about potential issues
- `log` - Important informational events
- `debug` - Detailed debugging information (development only)

### Audit Trail

The AuditLog model captures:

- `userId` - User who performed the action
- `businessId` - Business affected
- `action` - Action performed (e.g., "LOGIN", "REGISTER", "CREATE_BUSINESS")
- `resource` - Resource type (e.g., "User", "Business", "Conversation")
- `resourceId` - Specific resource ID
- `metadata` - Additional context (JSON)
- `ipAddress` - Client IP address
- `userAgent` - Client user agent
- `createdAt` - Timestamp

## Privacy

### Implemented Security Measures

- ✅ **GDPR-aware design** - Data isolation and deletion capabilities
- ✅ **Minimal data collection** - Only necessary data stored
- ✅ **Data retention policies** - Soft deletes and cascading deletes configured
- ✅ **Business-scoped data** - All customer data isolated by business
- ✅ **No AI training without consent** - Customer conversations not used for model training

### Privacy Controls

- Users can delete their accounts
- Business data can be deleted (with appropriate authorization)
- Message history retained per business policy
- Contact information stored only for customer service

## Network Security

### Implemented Security Measures

- ✅ **HTTPS recommended in production** - SSL/TLS required for production deployment
- ✅ **CORS restriction** - Only allowed origin configured
- ✅ **WebSocket security** - WSS recommended for production
- ✅ **Secure cookie flags** - Configured for production use

### Production Network Requirements

- TLS 1.2+ for all HTTPS connections
- Valid SSL certificate from trusted CA
- Webhook endpoint must be publicly accessible
- WebSocket connection over WSS in production

## Dependency Management

### Implemented Security Measures

- ✅ **Official packages only** - All dependencies are official, maintained packages
- ✅ **No deprecated SDKs** - Using current versions (Gemini: @google/genai, not deprecated packages)
- ✅ **pnpm lockfile** - pnpm-lock.yaml ensures reproducible builds
- ✅ **Workspace configuration** - allowBuilds configured for specific packages

### Security Best Practices

- Regular dependency updates (`pnpm update`)
- Security vulnerability scanning (npm audit, Snyk, etc.)
- Review security advisories for dependencies
- Use pinned versions in production

## Testing Security

### Implemented Security Measures

- ✅ **Authentication tests** - Login, register, token validation tested
- ✅ **Environment validation tests** - Environment variable validation tested
- ✅ **Rate limiting configuration** - Throttler configured and tested
- ✅ **Input validation tests** - DTO validation tested via class-validator

### Security Test Coverage

- Password hashing and verification
- JWT token generation and validation
- Business membership authorization
- Webhook signature verification
- Input validation on all DTOs
- Environment variable validation

## Known Limitations & Future Enhancements

### Current Limitations

- File upload validation not yet implemented (future: add file type/size validation)
- Advanced threat detection not implemented (future: integrate security monitoring)
- DDoS protection relies on hosting provider (future: consider Cloudflare, AWS Shield)
- No 2FA/MFA support (future: add multi-factor authentication)
- No session revocation mechanism (future: add token blacklist)

### Planned Security Enhancements

- Add file upload validation (file type, size, virus scanning)
- Implement security monitoring and alerting
- Add rate limiting to all endpoints (not just auth)
- Implement IP-based blocking for abuse
- Add security headers middleware (helmet.js integration)
- Implement request signing for critical operations
- Add encryption for sensitive data at rest
- Implement audit log retention and rotation
- Add security-related unit and integration tests

## Security Checklist

### Pre-Deployment Checklist

- [ ] Review and rotate all secrets
- [ ] Enable HTTPS with valid SSL certificate
- [ ] Configure production CORS origin
- [ ] Enable secure cookie flags
- [ ] Set up database backups
- [ ] Configure log aggregation and monitoring
- [ ] Enable security monitoring and alerting
- [ ] Review and update dependencies
- [ ] Run security vulnerability scan
- [ ] Test webhook signature verification
- [ ] Test rate limiting in production
- [ ] Review audit logs for anomalies
- [ ] Document incident response procedures

### Regular Maintenance

- [ ] Monthly dependency updates
- [ ] Quarterly security audit
- [ ] Regular secret rotation (quarterly)
- [ ] Review and update security documentation
- [ ] Monitor security advisories
- [ ] Test disaster recovery procedures

## Incident Response

### Security Incident Steps

1. **Identify** - Detect the security incident
2. **Contain** - Isolate affected systems
3. **Eradicate** - Remove the threat
4. **Recover** - Restore systems from backups
5. **Lessons Learned** - Document and improve processes

### Contact Information

For security issues or vulnerabilities:

- Create a private security advisory in GitHub
- Contact the development team directly
- Do not disclose vulnerabilities publicly until fixed

## Compliance

ReplyPilot is designed with the following compliance considerations:

- **GDPR** - Data protection and privacy controls
- **SOC 2** - Security controls for customer data (future certification)
- **HIPAA** - Healthcare data handling (if applicable, future enhancement)

_This security document is a living document and will be updated as security measures are enhanced._
