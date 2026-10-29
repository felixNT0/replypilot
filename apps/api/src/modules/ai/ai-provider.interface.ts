export interface AiProvider {
  generateResponse(
    businessKnowledge: BusinessKnowledge,
    conversationHistory: Message[],
    currentMessage: string,
    options?: AiOptions,
  ): Promise<string>;
}

export interface BusinessKnowledge {
  name: string;
  description?: string;
  industry?: string;
  address?: string;
  contactInfo?: string;
  openingHours?: string;
  products?: Product[];
  faqs?: FAQ[];
  responseTone?: string;
  preferredLanguage?: string;
}

export interface Message {
  content: string;
  senderType: 'CUSTOMER' | 'AI' | 'HUMAN';
  timestamp: Date;
}

export interface Product {
  name: string;
  description?: string;
  price?: string;
  category?: string;
}

export interface FAQ {
  question: string;
  answer: string;
}

export interface AiOptions {
  temperature?: number;
  maxTokens?: number;
  timeout?: number;
}
