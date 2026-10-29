import { Controller, Get, Post, Put, Body, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { BusinessesService } from './businesses.service';
import { CreateBusinessDto } from './dto/create-business.dto';
import { UpdateBusinessDto } from './dto/update-business.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/user.decorator';

@ApiTags('businesses')
@Controller('businesses')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class BusinessesController {
  constructor(private readonly businessesService: BusinessesService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new business' })
  async create(@CurrentUser('id') userId: string, @Body() dto: CreateBusinessDto) {
    return this.businessesService.create(userId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all businesses for current user' })
  async getUserBusinesses(@CurrentUser('id') userId: string) {
    return this.businessesService.getUserBusinesses(userId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get business by ID' })
  async getBusiness(@Param('id') businessId: string, @CurrentUser('id') userId: string) {
    return this.businessesService.findById(businessId, userId);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update business' })
  async updateBusiness(
    @Param('id') businessId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateBusinessDto,
  ) {
    return this.businessesService.update(businessId, userId, dto);
  }
}
