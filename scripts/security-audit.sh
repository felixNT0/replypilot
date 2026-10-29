#!/bin/bash

# Security Audit Script for ReplyPilot
# This script runs security checks on dependencies and the codebase

set -e

echo "🔒 Running Security Audit for ReplyPilot..."
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if pnpm is installed
if ! command -v pnpm &> /dev/null; then
    echo -e "${RED}❌ pnpm is not installed${NC}"
    exit 1
fi

echo -e "${GREEN}✓ pnpm is installed${NC}"
echo ""

# 1. Run pnpm audit
echo "📦 Running pnpm audit..."
if pnpm audit --audit-level moderate; then
    echo -e "${GREEN}✓ No high or moderate vulnerabilities found${NC}"
else
    echo -e "${YELLOW}⚠ Some vulnerabilities found. Review the output above.${NC}"
fi
echo ""

# 2. Check for outdated dependencies
echo "📊 Checking for outdated dependencies..."
pnpm outdated || echo -e "${YELLOW}⚠ Some dependencies are outdated${NC}"
echo ""

# 3. Check TypeScript compilation
echo "🔍 Checking TypeScript compilation..."
cd apps/api
if pnpm build; then
    echo -e "${GREEN}✓ TypeScript compilation successful${NC}"
else
    echo -e "${RED}❌ TypeScript compilation failed${NC}"
    exit 1
fi
cd ../..
echo ""

# 4. Run linting
echo "🧹 Running linter..."
if pnpm lint; then
    echo -e "${GREEN}✓ Linting passed${NC}"
else
    echo -e "${YELLOW}⚠ Linting found some issues${NC}"
fi
echo ""

# 5. Run tests
echo "🧪 Running tests..."
cd apps/api
if pnpm test; then
    echo -e "${GREEN}✓ All tests passed${NC}"
else
    echo -e "${RED}❌ Some tests failed${NC}"
    exit 1
fi
cd ../..
echo ""

# 6. Check for sensitive files
echo "🔐 Checking for sensitive files in git..."
if git ls-files | grep -E "\.env$|\.pem$|\.key$|id_rsa" > /dev/null; then
    echo -e "${RED}❌ WARNING: Potential sensitive files found in git!${NC}"
    git ls-files | grep -E "\.env$|\.pem$|\.key$|id_rsa"
else
    echo -e "${GREEN}✓ No sensitive files found in git${NC}"
fi
echo ""

# 7. Check .env.example
echo "📝 Checking .env.example..."
if [ -f .env.example ]; then
    echo -e "${GREEN}✓ .env.example exists${NC}"
else
    echo -e "${YELLOW}⚠ .env.example not found${NC}"
fi
echo ""

# 8. Check for hardcoded secrets
echo "🔍 Checking for hardcoded secrets in source code..."
if grep -r "password\s*=\s*\"" apps/ packages/ --include="*.ts" --include="*.js" | grep -v "node_modules" | grep -v "test" | grep -v "example" > /dev/null; then
    echo -e "${YELLOW}⚠ Potential hardcoded passwords found${NC}"
    grep -r "password\s*=\s*\"" apps/ packages/ --include="*.ts" --include="*.js" | grep -v "node_modules" | grep -v "test" | grep -v "example"
else
    echo -e "${GREEN}✓ No hardcoded passwords found${NC}"
fi
echo ""

echo "==================================="
echo -e "${GREEN}✅ Security Audit Complete${NC}"
echo "==================================="
echo ""
echo "Recommendations:"
echo "1. Review any vulnerabilities found by pnpm audit"
echo "2. Update outdated dependencies"
echo "3. Review any linting warnings"
echo "4. Ensure all tests pass before deployment"
echo "5. Review any sensitive file warnings"
echo "6. Run this script regularly (e.g., weekly)"
echo ""
