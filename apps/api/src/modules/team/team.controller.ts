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
import { TeamService } from "./team.service";
import { CreateInviteDto } from "./dto/create-invite.dto";
import { UpdateInviteDto } from "./dto/update-invite.dto";

@ApiTags("team")
@Controller("businesses/:businessId/team")
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class TeamController {
  constructor(private readonly teamService: TeamService) {}

  @Post("invites")
  @ApiOperation({ summary: "Create a team invite" })
  async createInvite(
    @Param("businessId") businessId: string,
    @CurrentUser("id") userId: string,
    @Body() dto: CreateInviteDto,
  ) {
    return this.teamService.createInvite(businessId, userId, dto);
  }

  @Get("invites")
  @ApiOperation({ summary: "Get all team invites for a business" })
  async getInvites(
    @Param("businessId") businessId: string,
    @CurrentUser("id") userId: string,
  ) {
    return this.teamService.getInvites(businessId, userId);
  }

  @Put("invites/:id")
  @ApiOperation({ summary: "Update team invite" })
  async updateInvite(
    @Param("businessId") businessId: string,
    @Param("id") inviteId: string,
    @CurrentUser("id") userId: string,
    @Body() dto: UpdateInviteDto,
  ) {
    return this.teamService.updateInvite(inviteId, businessId, userId, dto);
  }

  @Delete("invites/:id")
  @ApiOperation({ summary: "Delete team invite" })
  async deleteInvite(
    @Param("businessId") businessId: string,
    @Param("id") inviteId: string,
    @CurrentUser("id") userId: string,
  ) {
    return this.teamService.deleteInvite(inviteId, businessId, userId);
  }

  @Get("members")
  @ApiOperation({ summary: "Get team members" })
  async getMembers(
    @Param("businessId") businessId: string,
    @CurrentUser("id") userId: string,
  ) {
    return this.teamService.getMembers(businessId, userId);
  }
}
