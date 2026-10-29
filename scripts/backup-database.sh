#!/bin/bash

# Database Backup Script for ReplyPilot
# This script creates automated backups of the PostgreSQL database

set -e

# Load environment variables
if [ -f .env ]; then
    export $(cat .env | grep -v '^#' | xargs)
elif [ -f .env.production ]; then
    export $(cat .env.production | grep -v '^#' | xargs)
else
    echo "❌ Error: .env or .env.production file not found"
    exit 1
fi

# Configuration
BACKUP_DIR="./backups"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_FILE="${BACKUP_DIR}/replypilot_backup_${TIMESTAMP}.sql"
RETENTION_DAYS=30

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo "🗄️  Starting Database Backup..."
echo ""

# Parse DATABASE_URL
# Format: postgresql://user:password@host:port/database
DB_HOST=$(echo $DATABASE_URL | sed -n 's/.*@\([^:]*\):.*/\1/p')
DB_PORT=$(echo $DATABASE_URL | sed -n 's/.*:\([0-9]*\)\/.*/\1/p')
DB_NAME=$(echo $DATABASE_URL | sed -n 's/.*\/\([^?]*\).*/\1/p')
DB_USER=$(echo $DATABASE_URL | sed -n 's/\/\/\([^:]*\):.*/\1/p')
DB_PASSWORD=$(echo $DATABASE_URL | sed -n 's/.*:\([^@]*\)@.*/\1/p')

# Create backup directory if it doesn't exist
mkdir -p $BACKUP_DIR

echo "📊 Backup Configuration:"
echo "  Host: $DB_HOST"
echo "  Port: $DB_PORT"
echo "  Database: $DB_NAME"
echo "  Backup File: $BACKUP_FILE"
echo ""

# Check if pg_dump is installed
if ! command -v pg_dump &> /dev/null; then
    echo -e "${RED}❌ pg_dump is not installed${NC}"
    echo "Install PostgreSQL client tools:"
    echo "  macOS: brew install postgresql"
    echo "  Ubuntu: sudo apt-get install postgresql-client"
    exit 1
fi

# Create backup
echo "💾 Creating backup..."
PGPASSWORD=$DB_PASSWORD pg_dump -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME > $BACKUP_FILE

if [ $? -eq 0 ]; then
    echo -e "${GREEN}✓ Backup created successfully${NC}"
else
    echo -e "${RED}❌ Backup failed${NC}"
    exit 1
fi

# Compress backup
echo "🗜️  Compressing backup..."
gzip $BACKUP_FILE
BACKUP_FILE="${BACKUP_FILE}.gz"

if [ $? -eq 0 ]; then
    echo -e "${GREEN}✓ Backup compressed successfully${NC}"
else
    echo -e "${YELLOW}⚠ Compression failed, but backup is available${NC}"
fi

# Get file size
FILE_SIZE=$(du -h $BACKUP_FILE | cut -f1)
echo "📦 Backup size: $FILE_SIZE"

# Remove old backups (retention policy)
echo "🧹 Removing old backups (older than $RETENTION_DAYS days)..."
find $BACKUP_DIR -name "replypilot_backup_*.sql.gz" -mtime +$RETENTION_DAYS -delete
REMOVED_COUNT=$(find $BACKUP_DIR -name "replypilot_backup_*.sql.gz" | wc -l)
echo "📊 Retained backups: $REMOVED_COUNT"

echo ""
echo "==================================="
echo -e "${GREEN}✅ Database Backup Complete${NC}"
echo "==================================="
echo ""
echo "Backup saved to: $BACKUP_FILE"
echo ""
echo "To restore this backup:"
echo "  gunzip -c $BACKUP_FILE | psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME"
echo ""
