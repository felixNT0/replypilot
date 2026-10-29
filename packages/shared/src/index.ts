// Shared types and utilities for ReplyPilot

export interface Business {
  id: string;
  name: string;
  description?: string;
  industry?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface User {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Contact {
  id: string;
  businessId: string;
  whatsappNumber: string;
  name?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Conversation {
  id: string;
  businessId: string;
  contactId: string;
  mode: 'AI' | 'HUMAN';
  status: 'OPEN' | 'NEEDS_ATTENTION' | 'RESOLVED';
  assignedToId?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Message {
  id: string;
  conversationId: string;
  direction: 'INCOMING' | 'OUTGOING';
  senderType: 'CUSTOMER' | 'AI' | 'HUMAN';
  content: string;
  status: 'PENDING' | 'SENT' | 'DELIVERED' | 'READ' | 'FAILED';
  providerMessageId?: string;
  createdAt: Date;
  updatedAt: Date;
}
