import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../../common/prisma/prisma.service";
import { CreateTagDto } from "./dto/create-tag.dto";
import { UpdateTagDto } from "./dto/update-tag.dto";
import { CreateGroupDto } from "./dto/create-group.dto";
import { UpdateGroupDto } from "./dto/update-group.dto";

@Injectable()
export class SegmentationService {
  private readonly logger = new Logger(SegmentationService.name);

  constructor(private readonly prisma: PrismaService) {}

  // Tags
  async createTag(businessId: string, userId: string, dto: CreateTagDto) {
    await this.verifyBusinessAccess(businessId, userId);

    const tag = await this.prisma.contactTag.create({
      data: {
        businessId,
        name: dto.name,
        color: dto.color || "#25D366",
        description: dto.description,
      },
    });

    this.logger.log(`Tag created: ${tag.id} for business: ${businessId}`);
    return tag;
  }

  async getTags(businessId: string, userId: string) {
    await this.verifyBusinessAccess(businessId, userId);

    return this.prisma.contactTag.findMany({
      where: { businessId },
      orderBy: { createdAt: "desc" },
    });
  }

  async updateTag(tagId: string, businessId: string, userId: string, dto: UpdateTagDto) {
    await this.verifyBusinessAccess(businessId, userId);

    const tag = await this.prisma.contactTag.update({
      where: { id: tagId },
      data: dto,
    });

    this.logger.log(`Tag updated: ${tagId}`);
    return tag;
  }

  async deleteTag(tagId: string, businessId: string, userId: string) {
    await this.verifyBusinessAccess(businessId, userId);

    await this.prisma.contactTag.delete({
      where: { id: tagId },
    });

    this.logger.log(`Tag deleted: ${tagId}`);
    return { message: "Tag deleted successfully" };
  }

  // Groups
  async createGroup(businessId: string, userId: string, dto: CreateGroupDto) {
    await this.verifyBusinessAccess(businessId, userId);

    const group = await this.prisma.contactGroup.create({
      data: {
        businessId,
        name: dto.name,
        description: dto.description,
      },
    });

    this.logger.log(`Group created: ${group.id} for business: ${businessId}`);
    return group;
  }

  async getGroups(businessId: string, userId: string) {
    await this.verifyBusinessAccess(businessId, userId);

    return this.prisma.contactGroup.findMany({
      where: { businessId },
      include: {
        contacts: {
          select: {
            id: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });
  }

  async updateGroup(groupId: string, businessId: string, userId: string, dto: UpdateGroupDto) {
    await this.verifyBusinessAccess(businessId, userId);

    const group = await this.prisma.contactGroup.update({
      where: { id: groupId },
      data: dto,
    });

    this.logger.log(`Group updated: ${groupId}`);
    return group;
  }

  async deleteGroup(groupId: string, businessId: string, userId: string) {
    await this.verifyBusinessAccess(businessId, userId);

    await this.prisma.contactGroup.delete({
      where: { id: groupId },
    });

    this.logger.log(`Group deleted: ${groupId}`);
    return { message: "Group deleted successfully" };
  }

  // Assign contacts to tags/groups
  async assignTag(contactId: string, tagId: string, businessId: string, userId: string) {
    await this.verifyBusinessAccess(businessId, userId);

    const assignment = await this.prisma.contactTagAssignment.create({
      data: {
        contactId,
        tagId,
      },
    });

    this.logger.log(`Tag assigned to contact: ${contactId}`);
    return assignment;
  }

  async assignGroup(contactId: string, groupId: string, businessId: string, userId: string) {
    await this.verifyBusinessAccess(businessId, userId);

    const assignment = await this.prisma.contactGroupAssignment.create({
      data: {
        contactId,
        groupId,
      },
    });

    this.logger.log(`Group assigned to contact: ${contactId}`);
    return assignment;
  }

  async removeTag(contactId: string, tagId: string, businessId: string, userId: string) {
    await this.verifyBusinessAccess(businessId, userId);

    await this.prisma.contactTagAssignment.delete({
      where: {
        contactId_tagId: {
          contactId,
          tagId,
        },
      },
    });

    this.logger.log(`Tag removed from contact: ${contactId}`);
    return { message: "Tag removed successfully" };
  }

  async removeGroup(contactId: string, groupId: string, businessId: string, userId: string) {
    await this.verifyBusinessAccess(businessId, userId);

    await this.prisma.contactGroupAssignment.delete({
      where: {
        contactId_groupId: {
          contactId,
          groupId,
        },
      },
    });

    this.logger.log(`Group removed from contact: ${contactId}`);
    return { message: "Group removed successfully" };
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
      throw new NotFoundException("Business not found or access denied");
    }

    return membership;
  }
}
