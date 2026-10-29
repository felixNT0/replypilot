# WhatsApp Setup Guide

*This guide will be populated as WhatsApp integration is implemented.*

## Overview

ReplyPilot integrates with Meta's official WhatsApp Business Cloud API.

## Prerequisites

- Meta Developer Account
- Meta for Developers app configured
- WhatsApp Business API access

## Setup Steps

1. Create a Meta Developer Account
2. Create a new app with WhatsApp product
3. Configure webhook endpoint
4. Verify webhook signature
5. Obtain test phone number
6. Configure environment variables

## Environment Variables

```
META_APP_SECRET=
META_VERIFY_TOKEN=
WHATSAPP_ACCESS_TOKEN=
WHATSAPP_PHONE_NUMBER_ID=
WHATSAPP_BUSINESS_ACCOUNT_ID=
WHATSAPP_API_VERSION=
WHATSAPP_TEST_RECIPIENT=
```

## Webhook Configuration

- Webhook URL: `https://your-domain.com/api/webhooks/whatsapp`
- Webhook verify token: configured in environment
- Subscribe to: messages, message_status

## Testing

Use the Meta test environment to verify:
- Webhook verification
- Message reception
- Message sending
- Delivery status updates

*Detailed steps coming in Phase 4.*
