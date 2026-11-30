export interface AiProvider {
  generateResponse(
    businessKnowledge: BusinessKnowledge,
    conversationHistory: Message[],
    currentMessage: string,
    options?: AiOptions,
  ): Promise<string>;

  analyzeSentiment(message: string): Promise<{
    sentiment: "positive" | "neutral" | "negative";
    confidence: number;
  }>;

  translateText(
    text: string,
    sourceLanguage: string,
    targetLanguage: string,
  ): Promise<string>;

  generateInsights(context: string): Promise<
    Array<{
      type: "recommendation" | "trend" | "alert" | "opportunity";
      title: string;
      description: string;
      impact: "high" | "medium" | "low";
      category: string;
    }>
  >;
}

export interface SentimentResult {
  sentiment: "positive" | "neutral" | "negative";
  confidence: number;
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
