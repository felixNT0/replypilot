import { Injectable, ForbiddenException, NotFoundException, Logger } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { GeminiProvider } from './gemini.provider';
import { GenerateResponseDto } from './dto/generate-response.dto';
import { BusinessKnowledge, Message } from './ai-provider.interface';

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
