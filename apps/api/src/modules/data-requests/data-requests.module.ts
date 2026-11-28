import { Module } from "@nestjs/common";
import { DataRequestsController } from "./data-requests.controller";
import { DataRequestsService } from "./data-requests.service";
import { PrismaModule } from "../../common/prisma/prisma.module";

@Module({
  imports: [PrismaModule],
  controllers: [DataRequestsController],
  providers: [DataRequestsService],
  exports: [DataRequestsService],
})
export class DataRequestsModule {}
