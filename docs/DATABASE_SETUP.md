# Database Setup Guide

This guide covers setting up PostgreSQL for ReplyPilot in different environments.

## Local Development with Docker Compose (Recommended)

### Prerequisites
- Docker installed on your machine
- Docker Compose installed

### Steps

1. **Start PostgreSQL container:**

```bash
docker-compose up -d postgres
```

This will start PostgreSQL on port 5432 with the following default credentials:
- Database: `replypilot`
- User: `replypilot`
- Password: `replypilot_password`

2. **Update your `.env` file:**

```env
DATABASE_URL="postgresql://replypilot:replypilot_password@localhost:5432/replypilot?schema=public"
```

3. **Run migrations:**

```bash
cd apps/api
pnpm prisma:migrate
```

4. **Generate Prisma client:**

```bash
pnpm prisma:generate
```

5. **Optional: Seed database with test data:**

```bash
pnpm prisma:seed
```

This will create a test user (`test@example.com` / `password123`) and a test business.

### Docker Commands

```bash
# Start PostgreSQL
docker-compose up -d postgres

# Stop PostgreSQL
docker-compose down

# View logs
docker-compose logs postgres

# Access PostgreSQL CLI
docker-compose exec postgres psql -U replypilot -d replypilot

# Reset database (WARNING: deletes all data)
docker-compose down -v
docker-compose up -d postgres
pnpm prisma:migrate
```

## Local Development with Native PostgreSQL

### Prerequisites
- PostgreSQL installed locally (version 12 or higher)

### Steps

1. **Create database:**

```bash
createdb replypilot
```

2. **Create user (optional, if you want a dedicated user):**

```bash
psql -d postgres
CREATE USER replypilot WITH PASSWORD 'your_password';
GRANT ALL PRIVILEGES ON DATABASE replypilot TO replypilot;
\q
```

3. **Update your `.env` file:**

```env
DATABASE_URL="postgresql://replypilot:your_password@localhost:5432/replypilot?schema=public"
```

Or if using your default PostgreSQL user:

```env
DATABASE_URL="postgresql://your_user@localhost:5432/replypilot?schema=public"
```

4. **Run migrations:**

```bash
cd apps/api
pnpm prisma:migrate
```

5. **Generate Prisma client:**

```bash
pnpm prisma:generate
```

6. **Optional: Seed database:**

```bash
pnpm prisma:seed
```

## Cloud PostgreSQL

### Supabase

1. **Create a new project** at [supabase.com](https://supabase.com)

2. **Get your connection string** from Settings > Database

3. **Update your `.env` file:**

```env
DATABASE_URL="postgresql://postgres:[YOUR-PASSWORD]@db.[YOUR-PROJECT-REF].supabase.co:5432/postgres"
```

4. **Run migrations:**

```bash
cd apps/api
pnpm prisma:migrate
```

### Railway

1. **Create a new PostgreSQL database** at [railway.app](https://railway.app)

2. **Get your connection string** from the database dashboard

3. **Update your `.env` file:**

```env
DATABASE_URL="postgresql://postgres:[YOUR-PASSWORD]@[YOUR-INSTANCE].railway.app:5432/railway"
```

4. **Run migrations:**

```bash
cd apps/api
pnpm prisma:migrate
```

### Amazon RDS

1. **Create a PostgreSQL instance** in AWS RDS

2. **Configure security group** to allow your IP address

3. **Get your connection string** from the RDS console

4. **Update your `.env` file:**

```env
DATABASE_URL="postgresql://[USERNAME]:[PASSWORD]@[ENDPOINT]:5432/[DATABASE]"
```

5. **Run migrations:**

```bash
cd apps/api
pnpm prisma:migrate
```

## Prisma Studio

Prisma Studio is a visual database browser that lets you view and edit your data.

```bash
cd apps/api
pnpm prisma:studio
```

This will open Prisma Studio at `http://localhost:5555`

## Common Issues

### Connection Refused

**Problem:** `Can't reach database server at localhost:5432`

**Solutions:**
- Ensure PostgreSQL is running
- Check that the port is correct (default: 5432)
- Verify your DATABASE_URL matches your PostgreSQL configuration

### Authentication Failed

**Problem:** `password authentication failed for user`

**Solutions:**
- Verify the username and password in DATABASE_URL
- Check that the user exists in PostgreSQL
- Ensure the user has necessary permissions

### Migration Errors

**Problem:** Migrations fail to apply

**Solutions:**
- Check that your database is empty for the initial migration
- If you have existing tables, you may need to reset:
  ```bash
  pnpm prisma migrate reset
  ```
- Review the migration SQL file for syntax errors

### Schema Mismatch

**Problem:** Prisma client doesn't match database schema

**Solutions:**
- Regenerate Prisma client: `pnpm prisma:generate`
- If you modified the schema manually, run: `pnpm prisma db push`

## Database Migrations

### Create a new migration

```bash
cd apps/api
pnpm prisma migrate dev --name your_migration_name
```

### Apply pending migrations

```bash
pnpm prisma:migrate
```

### Reset database (WARNING: deletes all data)

```bash
pnpm prisma migrate reset
```

### View migration history

```bash
pnpm prisma migrate status
```

## Database Backup

### Backup with pg_dump

```bash
pg_dump replypilot > backup.sql
```

### Restore from backup

```bash
psql replypilot < backup.sql
```

### Backup with Docker

```bash
docker-compose exec postgres pg_dump -U replypilot replypilot > backup.sql
```

## Production Considerations

### Security

- Use strong passwords
- Enable SSL connections in production
- Restrict database access to your application servers only
- Use environment variables for credentials (never commit to git)

### Performance

- Enable connection pooling (Prisma supports this)
- Monitor slow queries
- Add appropriate indexes
- Consider read replicas for high-traffic applications

### Backups

- Set up automated backups
- Test restore procedures regularly
- Keep backups in multiple locations
- Document backup retention policy

## Troubleshooting

### Check database connection

```bash
cd apps/api
pnpm prisma db push --accept-data-loss
```

### View database logs (Docker)

```bash
docker-compose logs postgres
```

### Connect to database directly

```bash
psql postgresql://replypilot:replypilot_password@localhost:5432/replypilot
```

### Reset everything

```bash
# Stop and remove Docker volumes
docker-compose down -v

# Remove node_modules
pnpm clean

# Reinstall
pnpm install

# Start database
docker-compose up -d postgres

# Run migrations
cd apps/api
pnpm prisma:migrate
pnpm prisma:generate
```

## Next Steps

After setting up the database:

1. Configure your environment variables (WhatsApp, Gemini)
2. Run the application: `pnpm dev`
3. Create an account at http://localhost:3000
4. Create your first business
5. Configure WhatsApp integration
6. Test the inbox and AI features
