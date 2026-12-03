import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
} from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from "@nestjs/swagger";
import { CurrentUser } from "../../common/decorators/user.decorator";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { ContactsService } from "./contacts.service";
import { CreateContactDto } from "./dto/create-contact.dto";
import { UpdateContactDto } from "./dto/update-contact.dto";

@ApiTags("contacts")
@Controller("businesses/:businessId/contacts")
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ContactsController {
  constructor(private readonly contactsService: ContactsService) {}

  @Post('import')
  @ApiOperation({ summary: 'Bulk import contacts from CSV text' })
  async importCsv(
    @Param('businessId') businessId: string,
    @CurrentUser('id') userId: string,
    @Body() body: { csv: string },
  ) {
    return this.contactsService.importCsv(businessId, userId, body.csv || "");
  }

  @Post()
  @ApiOperation({ summary: "Create a new contact" })
  async create(
    @Param("businessId") businessId: string,
    @CurrentUser("id") userId: string,
    @Body() dto: CreateContactDto,
  ) {
    return this.contactsService.create(businessId, userId, dto);
  }

  @Get()
  @ApiOperation({ summary: "Get all contacts for a business" })
  @ApiQuery({ name: "q", required: false })
  async getContacts(
    @Param("businessId") businessId: string,
    @CurrentUser("id") userId: string,
    @Query("q") query?: string,
  ) {
    if (query) {
      return this.contactsService.search(businessId, userId, query);
    }
    return this.contactsService.findByBusiness(businessId, userId);
  }

  @Get(":id")
  @ApiOperation({ summary: "Get contact by ID" })
  async getContact(
    @Param("businessId") businessId: string,
    @Param("id") contactId: string,
    @CurrentUser("id") userId: string,
  ) {
    return this.contactsService.findById(contactId, businessId, userId);
  }

  @Put(":id")
  @ApiOperation({ summary: "Update contact" })
  async updateContact(
    @Param("businessId") businessId: string,
    @Param("id") contactId: string,
    @CurrentUser("id") userId: string,
    @Body() dto: UpdateContactDto,
  ) {
    return this.contactsService.update(contactId, businessId, userId, dto);
  }

  @Delete(":id")
  @ApiOperation({ summary: "Delete contact (soft delete)" })
  async deleteContact(
    @Param("businessId") businessId: string,
    @Param("id") contactId: string,
    @CurrentUser("id") userId: string,
  ) {
    return this.contactsService.remove(contactId, businessId, userId);
  }
}
