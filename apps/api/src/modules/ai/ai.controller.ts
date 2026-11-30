import { Body, Controller, Post, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { CurrentUser } from "../../common/decorators/user.decorator";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { AiService } from "./ai.service";
import { AnalyzeSentimentDto } from "./dto/analyze-sentiment.dto";
import { ConversationSentimentDto } from "./dto/conversation-sentiment.dto";
import { GenerateInsightsDto } from "./dto/generate-insights.dto";
import { GenerateResponseDto } from "./dto/generate-response.dto";
import { TranslateDto } from "./dto/translate.dto";

@ApiTags("ai")
@Controller("ai")
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post("generate")
  @ApiOperation({ summary: "Generate AI response for a conversation" })
  async generateResponse(
    @CurrentUser("id") userId: string,
    @Body() dto: GenerateResponseDto,
  ) {
    return this.aiService.generateResponse(dto.businessId, userId, dto);
  }

  @Post("sentiment")
  @ApiOperation({ summary: "Analyze sentiment of a message" })
  async analyzeSentiment(
    @CurrentUser("id") userId: string,
    @Body() dto: AnalyzeSentimentDto,
  ) {
    return this.aiService.analyzeSentiment(dto.businessId, userId, dto);
  }

  @Post("translate")
  @ApiOperation({ summary: "Translate text between languages" })
  async translate(
    @CurrentUser("id") userId: string,
    @Body() dto: TranslateDto,
  ) {
    return this.aiService.translate(dto.businessId, userId, dto);
  }

  @Post("insights")
  @ApiOperation({ summary: "Generate AI insights for a business" })
  async generateInsights(
    @CurrentUser("id") userId: string,
    @Body() dto: GenerateInsightsDto,
  ) {
    return this.aiService.generateInsights(dto.businessId, userId);
  }

  @Post("conversation-sentiment")
  @ApiOperation({
    summary: "Analyze sentiment of recent incoming conversation messages",
  })
  async analyzeConversationSentiment(
    @CurrentUser("id") userId: string,
    @Body() dto: ConversationSentimentDto,
  ) {
    return this.aiService.analyzeConversationSentiment(
      dto.businessId,
      userId,
      dto.limit,
    );
  }
}
