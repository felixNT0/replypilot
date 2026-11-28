import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  UseGuards,
} from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
} from "@nestjs/swagger";
import { CurrentUser } from "../../common/decorators/user.decorator";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { TemplatesService } from "./templates.service";
import { CreateTemplateDto } from "./dto/create-template.dto";
import { UpdateTemplateDto } from "./dto/update-template.dto";

@ApiTags("templates")
@Controller("businesses/:businessId/templates")
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class TemplatesController {
  constructor(private readonly templatesService: TemplatesService) {}

  @Post()
  @ApiOperation({ summary: "Create a new message template" })
  async create(
    @Param("businessId") businessId: string,
    @CurrentUser("id") userId: string,
    @Body() dto: CreateTemplateDto,
  ) {
    return this.templatesService.create(businessId, userId, dto);
  }

  @Get()
  @ApiOperation({ summary: "Get all templates for a business" })
  async getTemplates(
    @Param("businessId") businessId: string,
    @CurrentUser("id") userId: string,
  ) {
    return this.templatesService.findByBusiness(businessId, userId);
  }

  @Get(":id")
  @ApiOperation({ summary: "Get template by ID" })
  async getTemplate(
    @Param("businessId") businessId: string,
    @Param("id") templateId: string,
    @CurrentUser("id") userId: string,
  ) {
    return this.templatesService.findById(templateId, businessId, userId);
  }

  @Put(":id")
  @ApiOperation({ summary: "Update template" })
  async updateTemplate(
    @Param("businessId") businessId: string,
    @Param("id") templateId: string,
    @CurrentUser("id") userId: string,
    @Body() dto: UpdateTemplateDto,
  ) {
    return this.templatesService.update(templateId, businessId, userId, dto);
  }

  @Delete(":id")
  @ApiOperation({ summary: "Delete template" })
  async deleteTemplate(
    @Param("businessId") businessId: string,
    @Param("id") templateId: string,
    @CurrentUser("id") userId: string,
  ) {
    return this.templatesService.delete(templateId, businessId, userId);
  }
}
