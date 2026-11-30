import { Module } from "@nestjs/common";
import { PrismaModule } from "../../common/prisma/prisma.module";
import { WhatsAppModule } from "../whatsapp/whatsapp.module";
import { InteractiveController } from "./interactive.controller";
import { InteractiveService } from "./interactive.service";

@Module({
  imports: [PrismaModule, WhatsAppModule],
  controllers: [InteractiveController],
  providers: [InteractiveService],
  exports: [InteractiveService],
})
export class InteractiveModule {}
