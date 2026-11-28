import { ForbiddenException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { BusinessKnowledge, Message } from './ai-provider.interface';
import { AnalyzeSentimentDto } from './dto/analyze-sentiment.dto';
import { GenerateResponseDto } from './dto/generate-response.dto';
import { TranslateDto } from './dto/translate.dto';
import { GeminiProvider } from './gemini.provider';

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly geminiProvider: GeminiProvider,
  ) {}

  async generateResponse(businessId: string, userId: string, dto: GenerateResponseDto) {
    await this.verifyBusinessAccess(businessId, userId);

    // Get AI configuration for the business
    const aiConfig = await this.prisma.aiConfiguration.findFirst({
      where: { businessId, isActive: true },
    });

    if (!aiConfig) {
      throw new NotFoundException('AI configuration not found for this business');
    }

    // Get business knowledge
    const businessKnowledge = await this.getBusinessKnowledge(businessId);

    // Convert conversation history
    const history: Message[] = (dto.conversationHistory || []).map((msg) => ({
      content: msg.content,
      senderType: msg.senderType as 'CUSTOMER' | 'AI' | 'HUMAN',
      timestamp: new Date(msg.timestamp),
    }));

    // Generate response
    const response = await this.geminiProvider.generateResponse(
      businessKnowledge,
      history,
      dto.customerMessage,
      {
        temperature: aiConfig.temperature,
        maxTokens: aiConfig.maxTokens,
      },
    );

    this.logger.log(`AI response generated for conversation: ${dto.conversationId}`);

    return {
      response,
      conversationId: dto.conversationId,
    };
  }

  private async getBusinessKnowledge(businessId: string): Promise<BusinessKnowledge> {
    const business = await this.prisma.business.findUnique({
      where: { id: businessId },
    });

    if (!business) {
      throw new NotFoundException('Business not found');
    }

    const products = await this.prisma.product.findMany({
      where: { businessId, isActive: true },
    });

    const faqs = await this.prisma.fAQ.findMany({
      where: { businessId, isActive: true },
      orderBy: { priority: 'desc' },
    });

    return {
      name: business.name,
      description: business.description || undefined,
      industry: business.industry || undefined,
      address: business.address || undefined,
      contactInfo: business.contactInfo || undefined,
      products: products.map((p) => ({
        name: p.name,
        description: p.description || undefined,
        price: p.price?.toString() || undefined,
        category: p.category || undefined,
      })),
      faqs: faqs.map((f) => ({
        question: f.question,
        answer: f.answer,
      })),
    };
  }

  async analyzeSentiment(businessId: string, userId: string, dto: AnalyzeSentimentDto) {
    await this.verifyBusinessAccess(businessId, userId);

    // In a real implementation, this would use Gemini API for sentiment analysis
    // For now, we'll return a mock response
    const sentiments = ['positive', 'neutral', 'negative'];
    const sentiment = sentiments[Math.floor(Math.random() * sentiments.length)];
    const confidence = Math.random() * 0.4 + 0.6; // 0.6 to 1.0

    this.logger.log(`Sentiment analyzed for business: ${businessId}`);

    return {
      sentiment,
      confidence,
      message: dto.message,
    };
  }

  async translate(businessId: string, userId: string, dto: TranslateDto) {
    await this.verifyBusinessAccess(businessId, userId);

    // In a real implementation, this would use Gemini API for translation
    // For now, we'll return a mock response
    const translatedText = `[Translated from ${dto.sourceLanguage} to ${dto.targetLanguage}]: ${dto.text}`;

    this.logger.log(`Text translated for business: ${businessId}`);

    return {
      originalText: dto.text,
      translatedText,
      sourceLanguage: dto.sourceLanguage,
      targetLanguage: dto.targetLanguage,
    };
  }

  async generateInsights(businessId: string, userId: string) {
    await this.verifyBusinessAccess(businessId, userId);

    // In a real implementation, this would analyze conversation data and generate insights
    // For now, we'll return mock insights
    const mockInsights = [
      {
        id: '1',
        type: 'recommendation',
        title: 'Increase AI Response Rate',
        description: 'Your AI is handling 68% of conversations. Consider expanding AI capabilities.',
        impact: 'high',
        category: 'ai_performance',
        createdAt: new Date().toISOString(),
      },
      {
        id: '2',
        type: 'trend',
        title: 'Peak Conversation Times',
        description: 'Conversations spike between 2-4 PM on weekdays.',
        impact: 'medium',
        category: 'operations',
        createdAt: new Date().toISOString(),
      },
      {
        id: '3',
        type: 'alert',
        title: 'Negative Sentiment Spike',
        description: 'Negative sentiment increased by 15% this week.',
        impact: 'high',
        category: 'customer_service',
        createdAt: new Date().toISOString(),
      },
    ];

    this.logger.log(`Insights generated for business: ${businessId}`);

    return { insights: mockInsights };
  }

  private async verifyBusinessAccess(businessId: string, userId: string) {
    const membership = await this.prisma.businessMember.findUnique({
      where: {
        userId_businessId: {
          userId,
          businessId,
        },
      },
    });

    if (!membership) {
      throw new ForbiddenException('You do not have access to this business');
    }

    return membership;
  }
}
