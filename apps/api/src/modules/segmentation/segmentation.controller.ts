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
import { SegmentationService } from "./segmentation.service";
import { CreateTagDto } from "./dto/create-tag.dto";
import { UpdateTagDto } from "./dto/update-tag.dto";
import { CreateGroupDto } from "./dto/create-group.dto";
import { UpdateGroupDto } from "./dto/update-group.dto";

@ApiTags("segmentation")
@Controller("businesses/:businessId/segmentation")
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class SegmentationController {
  constructor(private readonly segmentationService: SegmentationService) {}

  // Tags
  @Post("tags")
  @ApiOperation({ summary: "Create a new contact tag" })
  async createTag(
    @Param("businessId") businessId: string,
    @CurrentUser("id") userId: string,
    @Body() dto: CreateTagDto,
  ) {
    return this.segmentationService.createTag(businessId, userId, dto);
  }

  @Get("tags")
  @ApiOperation({ summary: "Get all tags for a business" })
  async getTags(
    @Param("businessId") businessId: string,
    @CurrentUser("id") userId: string,
  ) {
    return this.segmentationService.getTags(businessId, userId);
  }

  @Put("tags/:id")
  @ApiOperation({ summary: "Update tag" })
  async updateTag(
    @Param("businessId") businessId: string,
    @Param("id") tagId: string,
    @CurrentUser("id") userId: string,
    @Body() dto: UpdateTagDto,
  ) {
    return this.segmentationService.updateTag(tagId, businessId, userId, dto);
  }

  @Delete("tags/:id")
  @ApiOperation({ summary: "Delete tag" })
  async deleteTag(
    @Param("businessId") businessId: string,
    @Param("id") tagId: string,
    @CurrentUser("id") userId: string,
  ) {
    return this.segmentationService.deleteTag(tagId, businessId, userId);
  }

  // Groups
  @Post("groups")
  @ApiOperation({ summary: "Create a new contact group" })
  async createGroup(
    @Param("businessId") businessId: string,
    @CurrentUser("id") userId: string,
    @Body() dto: CreateGroupDto,
  ) {
    return this.segmentationService.createGroup(businessId, userId, dto);
  }

  @Get("groups")
  @ApiOperation({ summary: "Get all groups for a business" })
  async getGroups(
    @Param("businessId") businessId: string,
    @CurrentUser("id") userId: string,
  ) {
    return this.segmentationService.getGroups(businessId, userId);
  }

  @Put("groups/:id")
  @ApiOperation({ summary: "Update group" })
  async updateGroup(
    @Param("businessId") businessId: string,
    @Param("id") groupId: string,
    @CurrentUser("id") userId: string,
    @Body() dto: UpdateGroupDto,
  ) {
    return this.segmentationService.updateGroup(groupId, businessId, userId, dto);
  }

  @Delete("groups/:id")
  @ApiOperation({ summary: "Delete group" })
  async deleteGroup(
    @Param("businessId") businessId: string,
    @Param("id") groupId: string,
    @CurrentUser("id") userId: string,
  ) {
    return this.segmentationService.deleteGroup(groupId, businessId, userId);
  }

  // Assign contacts to tags/groups
  @Post("contacts/:contactId/tags/:tagId")
  @ApiOperation({ summary: "Assign tag to contact" })
  async assignTag(
    @Param("businessId") businessId: string,
    @Param("contactId") contactId: string,
    @Param("tagId") tagId: string,
    @CurrentUser("id") userId: string,
  ) {
    return this.segmentationService.assignTag(contactId, tagId, businessId, userId);
  }

  @Post("contacts/:contactId/groups/:groupId")
  @ApiOperation({ summary: "Assign group to contact" })
  async assignGroup(
    @Param("businessId") businessId: string,
    @Param("contactId") contactId: string,
    @Param("groupId") groupId: string,
    @CurrentUser("id") userId: string,
  ) {
    return this.segmentationService.assignGroup(contactId, groupId, businessId, userId);
  }

  @Delete("contacts/:contactId/tags/:tagId")
  @ApiOperation({ summary: "Remove tag from contact" })
  async removeTag(
    @Param("businessId") businessId: string,
    @Param("contactId") contactId: string,
    @Param("tagId") tagId: string,
    @CurrentUser("id") userId: string,
  ) {
    return this.segmentationService.removeTag(contactId, tagId, businessId, userId);
  }

  @Delete("contacts/:contactId/groups/:groupId")
  @ApiOperation({ summary: "Remove group from contact" })
  async removeGroup(
    @Param("businessId") businessId: string,
    @Param("contactId") contactId: string,
    @Param("groupId") groupId: string,
    @CurrentUser("id") userId: string,
  ) {
    return this.segmentationService.removeGroup(contactId, groupId, businessId, userId);
  }
}
