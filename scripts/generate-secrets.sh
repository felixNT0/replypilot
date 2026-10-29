#!/bin/bash

# Secrets Generation Script for ReplyPilot
# This script generates cryptographically secure secrets for production use

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo "🔐 ReplyPilot Secrets Generator"
echo "================================"
echo ""
echo "This script will generate secure secrets for your production deployment."
echo "Copy the output below to your .env.production file."
echo ""

# Function to generate random string
generate_secret() {
    local length=$1
    openssl rand -base64 $length | tr -d '=+/' | cut -c1-$length
}

# Function to generate UUID
generate_uuid() {
    uuidgen || python3 -c "import uuid; print(uuid.uuid4())" || cat /proc/sys/kernel/random/uuid
}

echo -e "${BLUE}Generated Secrets:${NC}"
echo ""

# JWT Secret (32 bytes = 256 bits)
JWT_SECRET=$(generate_secret 32)
echo "JWT_SECRET=$JWT_SECRET"
echo ""

# Meta Verify Token (random string)
META_VERIFY_TOKEN=$(generate_secret 24)
echo "META_VERIFY_TOKEN=$META_VERIFY_TOKEN"
echo ""

# Database Password (if you need a new one)
DB_PASSWORD=$(generate_secret 24)
echo "# Database Password (for DATABASE_URL):"
echo "# DB_PASSWORD=$DB_PASSWORD"
echo ""

echo -e "${YELLOW}⚠️  IMPORTANT NOTES:${NC}"
echo ""
echo "1. Copy these secrets to your .env.production file"
echo "2. DO NOT commit .env.production to version control"
echo "3. Store these secrets securely (e.g., AWS Secrets Manager, HashiCorp Vault)"
echo "4. For the Meta secrets (META_APP_SECRET, WHATSAPP_ACCESS_TOKEN, etc.),"
echo "   you must obtain them from https://developers.facebook.com/apps/"
echo "5. For GEMINI_API_KEY, obtain it from https://makersuite.google.com/app/apikey"
echo ""

echo -e "${GREEN}✅ Secrets generated successfully${NC}"
echo ""
