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

    const result = await this.geminiProvider.analyzeSentiment(dto.message);

    this.logger.log(`Sentiment analyzed for business: ${businessId}`);

    return {
      ...result,
      message: dto.message,
    };
  }

  async translate(businessId: string, userId: string, dto: TranslateDto) {
    await this.verifyBusinessAccess(businessId, userId);

    const translatedText = await this.geminiProvider.translateText(
      dto.text,
      dto.sourceLanguage,
      dto.targetLanguage,
    );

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

    const context = await this.buildInsightsContext(businessId);
    const insights = await this.geminiProvider.generateInsights(context);

    this.logger.log(`Insights generated for business: ${businessId}`);

    return {
      insights: insights.map((insight, index) => ({
        id: `${Date.now()}-${index}`,
        ...insight,
        createdAt: new Date().toISOString(),
      })),
    };
  }

  private async buildInsightsContext(businessId: string): Promise<string> {
    const [conversationCount, messageCount, contactCount, recentConversations] =
      await Promise.all([
        this.prisma.conversation.count({ where: { businessId } }),
        this.prisma.message.count({
          where: { conversation: { businessId } },
        }),
        this.prisma.contact.count({ where: { businessId } }),
        this.prisma.conversation.findMany({
          where: { businessId },
          orderBy: { updatedAt: "desc" },
          take: 20,
          select: {
            status: true,
            mode: true,
            assignedToId: true,
            updatedAt: true,
          },
        }),
      ]);

    const openCount = recentConversations.filter(
      (c) => c.status === "OPEN",
    ).length;
    const aiModeCount = recentConversations.filter(
      (c) => c.mode === "AI",
    ).length;
    const assignedCount = recentConversations.filter(
      (c) => c.assignedToId,
    ).length;

    return [
      `Total conversations: ${conversationCount}`,
      `Total messages: ${messageCount}`,
      `Total contacts: ${contactCount}`,
      `Open conversations (recent 20): ${openCount}`,
      `AI-mode conversations (recent 20): ${aiModeCount}`,
      `Assigned conversations (recent 20): ${assignedCount}`,
    ].join("\n");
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
