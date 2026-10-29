import { Body, Controller, Post, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { CurrentUser } from "../../common/decorators/user.decorator";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { AiService } from "./ai.service";
import { GenerateResponseDto } from "./dto/generate-response.dto";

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
}
